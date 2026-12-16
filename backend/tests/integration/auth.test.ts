import {describe,it,expect,beforeEach} from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import {createHash} from 'node:crypto';
import {createApp} from '../../src/app.js';
import {RegisterUser} from '../../src/application/use-cases/RegisterUser.js';
import {LoginUser} from '../../src/application/use-cases/LoginUser.js';
import {LogoutUser} from '../../src/application/use-cases/LogoutUser.js';
import {GetCurrentUser} from '../../src/application/use-cases/GetCurrentUser.js';
import {RequestPasswordReset} from '../../src/application/use-cases/RequestPasswordReset.js';
import {ResetPassword} from '../../src/application/use-cases/ResetPassword.js';
import {JwtTokenIssuer} from '../../src/infrastructure/auth/JwtTokenIssuer.js';
import type {UserRecord,UserRepository,NewUser} from '../../src/domain/repositories/UserRepository.js';
import type {AuthRepository} from '../../src/domain/repositories/AuthRepository.js';
import type {ResetLinkSink} from '../../src/application/interfaces/ResetLinkSink.js';
import type {RoleName} from '../../src/domain/enums/role.js';
import type {SignOptions} from 'jsonwebtoken';

const secret='test-secret-strong-enough-for-unit-testing-123456789';
const registered={email:'example@bakhsh.test',fullName:'Example Person',phone:'+923001234567',role:'DONOR' as RoleName};
const password='SecurePassword1!';
function makeFixture(expiresIn:SignOptions['expiresIn']='1h'){
 const users=new Map<string,UserRecord>();
 const sessions=new Map<string,{userId:string;expiresAt:Date;revoked:boolean}>();
 const resets=new Map<string,{userId:string;expiresAt:Date;used:boolean}>();
 const delivered:{email:string;token:string}[]=[];
 const repo:UserRepository={
  async findByEmail(email){return [...users.values()].find(u=>u.email===email)??null;},
  async createRegistration(user:NewUser){
   const saved:UserRecord={id:'u-'+(users.size+1),email:user.email,fullName:user.fullName,phone:user.phone,passwordHash:user.passwordHash,role:user.role};
   users.set(saved.id,saved);return saved;
  },
 };
 const auth:AuthRepository={
  async findUserById(id){return users.get(id)??null;},
  async createSession(id,sid,expiresAt){sessions.set(sid,{userId:id,expiresAt,revoked:false});},
  async isSessionActive(id,sid){const s=sessions.get(sid);return !!s&&s.userId===id&&!s.revoked&&s.expiresAt>new Date();},
  async revokeSession(id,sid){const s=sessions.get(sid);if(s&&s.userId===id)s.revoked=true;},
  async createResetToken(id,hash,expiresAt){for(const [key,value] of resets)if(value.userId===id)resets.delete(key);resets.set(hash,{userId:id,expiresAt,used:false});},
  async consumeResetToken(hash,newHash,now){
   const t=resets.get(hash);if(!t||t.used||t.expiresAt<=now)return false;
   t.used=true;const user=users.get(t.userId);if(!user)return false;
   user.passwordHash=newHash;for(const s of sessions.values())if(s.userId===t.userId)s.revoked=true;
   return true;
  },
 };
 const sink:ResetLinkSink={async deliver(email,token){delivered.push({email,token});}};
 const tokens=new JwtTokenIssuer(secret,expiresIn);
 const app=createApp({FRONTEND_URL:'http://localhost:5173'},{
  registerUser:new RegisterUser(repo),sessions:auth,tokens,
  auth:{login:new LoginUser(repo,auth,tokens),logout:new LogoutUser(auth),current:new GetCurrentUser(auth),forgot:new RequestPasswordReset(repo,auth,sink),reset:new ResetPassword(auth)},
 });
 return {app,users,sessions,resets,delivered,tokens};
}
const loginBody={email:registered.email.toUpperCase(),password};
describe('authentication integration',()=>{
 let f:ReturnType<typeof makeFixture>;
 beforeEach(async()=>{f=makeFixture();f.users.set('u-1',{id:'u-1',...registered,passwordHash:await bcrypt.hash(password,4)});});
 it('logs in with normalized email, returns database role and no password hash',async()=>{
  const r=await request(f.app).post('/api/auth/login').send(loginBody);
  expect(r.status).toBe(200);expect(r.body.data.user.role).toBe('DONOR');expect(r.body.data.user.email).toBe(registered.email);
  expect(r.body.data.user.passwordHash).toBeUndefined();expect(r.body.data.accessToken).toBeTruthy();
  const p=f.tokens.verify(r.body.data.accessToken);expect(p.role).toBe('DONOR');expect(p.sub).toBe('u-1');
 });
 it('does not reveal unknown email versus wrong password',async()=>{
  const wrong=await request(f.app).post('/api/auth/login').send({...loginBody,password:'bad'});
  const missing=await request(f.app).post('/api/auth/login').send({...loginBody,email:'nobody@bakhsh.test'});
  expect(wrong.status).toBe(401);expect(missing.status).toBe(401);expect(wrong.body).toEqual(missing.body);
 });
 it('protects current user from missing, malformed and forged tokens',async()=>{
  const absent=await request(f.app).get('/api/auth/me');
  const malformed=await request(f.app).get('/api/auth/me').set('Authorization','Bearer not-a-jwt');
  const forged=f.tokens.issue('u-1','DONOR','nonexistent-session');
  const withoutSession=await request(f.app).get('/api/auth/me').set('Authorization',`Bearer ${forged.accessToken}`);
  expect(absent.status).toBe(401);expect(malformed.status).toBe(401);expect(withoutSession.status).toBe(401);
 });
 it('allows current user and revokes server session at logout',async()=>{
  const login=await request(f.app).post('/api/auth/login').send(loginBody);const token=login.body.data.accessToken as string;
  expect((await request(f.app).get('/api/auth/me').set('Authorization',`Bearer ${token}`)).status).toBe(200);
  expect((await request(f.app).post('/api/auth/logout').set('Authorization',`Bearer ${token}`).send({})).status).toBe(204);
  expect((await request(f.app).get('/api/auth/me').set('Authorization',`Bearer ${token}`)).status).toBe(401);
 });
 it('rejects an expired JWT',async()=>{
  const short=makeFixture('-1s');
  short.users.set('u-1',f.users.get('u-1')!);
  const login=await request(short.app).post('/api/auth/login').send(loginBody);
  expect(login.status).toBe(200);
  expect((await request(short.app).get('/api/auth/me').set('Authorization',`Bearer ${login.body.data.accessToken}`)).status).toBe(401);
 });
 it('keeps unknown-account forgot-password response generic',async()=>{
  const known=await request(f.app).post('/api/auth/forgot-password').send({email:registered.email});
  const unknown=await request(f.app).post('/api/auth/forgot-password').send({email:'unknown@bakhsh.test'});
  expect(known.status).toBe(200);expect(unknown.status).toBe(200);expect(known.body).toEqual(unknown.body);
  expect(f.delivered).toHaveLength(1);
  expect(JSON.stringify(known.body)).not.toContain(f.delivered[0]!.token);
 });
 it('resets password once, hashes new password, and revokes active sessions',async()=>{
  const login=await request(f.app).post('/api/auth/login').send(loginBody);
  await request(f.app).post('/api/auth/forgot-password').send({email:registered.email});
  const token=f.delivered[0]!.token;
  const stored=f.resets.get(createHash('sha256').update(token).digest('hex'));
  expect(stored).toBeDefined();expect(f.resets.has(token)).toBe(false);
  const body={token,password:'AnEvenStronger2!',confirmPassword:'AnEvenStronger2!'};
  expect((await request(f.app).post('/api/auth/reset-password').send(body)).status).toBe(200);
  expect(await bcrypt.compare(body.password,f.users.get('u-1')!.passwordHash)).toBe(true);
  expect((await request(f.app).post('/api/auth/reset-password').send(body)).status).toBe(400);
  expect((await request(f.app).get('/api/auth/me').set('Authorization',`Bearer ${login.body.data.accessToken}`)).status).toBe(401);
  expect((await request(f.app).post('/api/auth/login').send({email:registered.email,password})).status).toBe(401);
  expect((await request(f.app).post('/api/auth/login').send({email:registered.email,password:body.password})).status).toBe(200);
 });
 it('rejects expired reset token and mismatched passwords',async()=>{
  await request(f.app).post('/api/auth/forgot-password').send({email:registered.email});
  const token=f.delivered[0]!.token,hash=createHash('sha256').update(token).digest('hex');
  f.resets.get(hash)!.expiresAt=new Date(Date.now()-1000);
  expect((await request(f.app).post('/api/auth/reset-password').send({token,password:'NewPassword123!',confirmPassword:'NewPassword123!'})).status).toBe(400);
  expect((await request(f.app).post('/api/auth/reset-password').send({token,password:'NewPassword123!',confirmPassword:'mismatch'})).status).toBe(400);
 });
});

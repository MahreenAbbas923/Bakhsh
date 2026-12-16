import {describe,it,expect,beforeEach,vi} from 'vitest';
import request from 'supertest';
import {createApp} from '../../src/app.js';
import {AuthorizeResources} from '../../src/application/use-cases/AuthorizeResources.js';
import {JwtTokenIssuer} from '../../src/infrastructure/auth/JwtTokenIssuer.js';
import type {AuthRepository} from '../../src/domain/repositories/AuthRepository.js';
import type {AuthorizationRepository,OrganizationProfile,VerificationRecord} from '../../src/domain/repositories/AuthorizationRepository.js';
import type {UserRecord} from '../../src/domain/repositories/UserRepository.js';
import type {RoleName} from '../../src/domain/enums/role.js';
import {RegisterUser} from '../../src/application/use-cases/RegisterUser.js';
const ids={donor:'11111111-1111-4111-8111-111111111111',donor2:'22222222-2222-4222-8222-222222222222',ngo:'33333333-3333-4333-8333-333333333333',ngo2:'44444444-4444-4444-8444-444444444444',volunteer:'55555555-5555-4555-8555-555555555555',admin:'66666666-6666-4666-8666-666666666666',verification:'77777777-7777-4777-8777-777777777777',org:'88888888-8888-4888-8888-888888888888'};
const rawUsers:Record<string,RoleName>={[ids.donor]:'DONOR',[ids.donor2]:'DONOR',[ids.ngo]:'NGO',[ids.ngo2]:'NGO',[ids.volunteer]:'VOLUNTEER',[ids.admin]:'ADMIN'};
const secret='security-test-secret-is-more-than-thirty-two-characters';
function fixture(){
 const users=new Map<string,UserRecord>(Object.entries(rawUsers).map(([id,role])=>[id,{id,role,email:id+'@example.test',fullName:'Test user',phone:'+923001234567',passwordHash:'never-return'}]));
 const disabled=new Set<string>(),sessions=new Map<string,string>();
 const organization:OrganizationProfile={id:ids.org,ownerId:ids.ngo,name:'NGO A',type:'NGO',contactPerson:'Contact',contactPhone:'+923001234567',address:'Example Road',city:'Islamabad',registrationNumber:null};
 const record:VerificationRecord={id:ids.verification,status:'PENDING',userId:ids.donor,organizationId:null,subjectOwnerId:ids.donor};
 const writes:string[]=[];
 const repository:AuthorizationRepository={
  async getPrivateUser(id){const u=users.get(id);return u?{id:u.id,fullName:u.fullName,email:u.email,phone:u.phone,role:u.role}:null;},
  async updatePrivateUser(id,input){writes.push('donor');const u=users.get(id)!;Object.assign(u,input);return {id:u.id,fullName:u.fullName,email:u.email,phone:u.phone,role:u.role};},
  async getOrganization(id){return id===ids.org?organization:null;},
  async updateOrganization(_id,_owner,input){writes.push('organization');Object.assign(organization,input);return organization;},
  async getVolunteerByUser(id){return id===ids.volunteer?{id:'99999999-9999-4999-8999-999999999999',userId:id,availability:false,vehicleType:null}:null;},
  async updateVolunteerByUser(id,input){writes.push('volunteer');return{id:'99999999-9999-4999-8999-999999999999',userId:id,availability:input.availability,vehicleType:null};},
  async listVerifications(){return[record];},
  async getVerification(id){return id===ids.verification?record:null;},
  async decideVerification(_id,_reviewer,_status,decision){writes.push('verification');record.status=decision;return true;},
 };
 const auth:AuthRepository={
  async findUserById(id){return disabled.has(id)?null:users.get(id)??null;},
  async createSession(userId,sessionId){sessions.set(sessionId,userId);},
  async isSessionActive(userId,sid){return sessions.get(sid)===userId&&!disabled.has(userId);},
  async revokeSession(_userId,sid){sessions.delete(sid);},
  async createResetToken(){},async consumeResetToken(){return false;},
 };
 const tokenIssuer=new JwtTokenIssuer(secret,'1h');
 const registration=new RegisterUser({findByEmail:async()=>null,createRegistration:async()=>{throw new Error('not used');}});
 const app=createApp({FRONTEND_URL:'http://localhost:5173'},{
  registerUser:registration,sessions:auth,tokens:tokenIssuer,authorization:new AuthorizeResources(repository),
 });
 const getToken=(id:string,role=rawUsers[id],sessionId='session-'+id)=>{
  sessions.set(sessionId,id);
  return tokenIssuer.issue(id,role!,sessionId).accessToken;
 };
 const headers=(token:string)=>({Authorization:'Bearer '+token});
 return {app,users,disabled,organization,record,writes,getToken,headers,tokenIssuer,sessions};
}
describe('RBAC security matrix',()=>{
 let f:ReturnType<typeof fixture>;
 beforeEach(()=>{f=fixture();});
 it('rejects missing, invalid, expired and non-session tokens',async()=>{
  const path='/api/donors/'+ids.donor;
  expect((await request(f.app).get(path)).status).toBe(401);
  expect((await request(f.app).get(path).set(f.headers('malformed'))).status).toBe(401);
  f.sessions.set('expired',ids.donor);
  const expired=new JwtTokenIssuer(secret,'-1s').issue(ids.donor,'DONOR','expired').accessToken;
  expect((await request(f.app).get(path).set(f.headers(expired))).status).toBe(401);
  const missingSession=f.tokenIssuer.issue(ids.donor,'DONOR','unregistered').accessToken;
  expect((await request(f.app).get(path).set(f.headers(missingSession))).status).toBe(401);
 });
 it('rejects disabled accounts and role claims stale relative to database',async()=>{
  const token=f.getToken(ids.donor);
  f.disabled.add(ids.donor);
  expect((await request(f.app).get('/api/donors/'+ids.donor).set(f.headers(token))).status).toBe(401);
  f.disabled.delete(ids.donor);
  f.users.get(ids.donor)!.role='NGO';
  expect((await request(f.app).get('/api/donors/'+ids.donor).set(f.headers(token))).status).toBe(401);
 });
 it('allows donor own read and safe update',async()=>{
  const token=f.getToken(ids.donor);
  expect((await request(f.app).get('/api/donors/'+ids.donor).set(f.headers(token))).status).toBe(200);
  const result=await request(f.app).patch('/api/donors/'+ids.donor).set(f.headers(token)).send({fullName:'Updated Donor'});
  expect(result.status).toBe(200);expect(result.body.data.fullName).toBe('Updated Donor');
  expect(result.body.data.passwordHash).toBeUndefined();
 });
 it('blocks donor accessing another donor via URL tampering and request-body role tampering',async()=>{
  const token=f.getToken(ids.donor);
  expect((await request(f.app).get('/api/donors/'+ids.donor2).set(f.headers(token))).status).toBe(403);
  expect((await request(f.app).patch('/api/donors/'+ids.donor2).set(f.headers(token)).send({fullName:'Takeover'})).status).toBe(403);
  expect((await request(f.app).patch('/api/donors/'+ids.donor).set(f.headers(token)).send({role:'ADMIN'})).status).toBe(400);
  expect(f.writes).toEqual([]);
 });
 it('blocks donor at NGO resources and NGO at donor resources',async()=>{
  const donor=f.getToken(ids.donor);
  const ngo=f.getToken(ids.ngo);
  expect((await request(f.app).patch('/api/ngos/'+ids.org).set(f.headers(donor)).send({city:'Karachi'})).status).toBe(403);
  expect((await request(f.app).patch('/api/donors/'+ids.donor).set(f.headers(ngo)).send({fullName:'Override'})).status).toBe(403);
  expect(f.writes).toEqual([]);
 });
 it('blocks an NGO changing a different NGO owned organization',async()=>{
  const token=f.getToken(ids.ngo2);
  expect((await request(f.app).get('/api/ngos/'+ids.org).set(f.headers(token))).status).toBe(403);
  expect((await request(f.app).patch('/api/ngos/'+ids.org).set(f.headers(token)).send({city:'Peshawar'})).status).toBe(403);
  expect(f.writes).toEqual([]);
 });
 it('allows owner NGO to update permitted fields but not owner ID',async()=>{
  const token=f.getToken(ids.ngo);
  const updated=await request(f.app).patch('/api/ngos/'+ids.org).set(f.headers(token)).send({city:'Rawalpindi'});
  expect(updated.status).toBe(200);expect(updated.body.data.city).toBe('Rawalpindi');
  expect((await request(f.app).patch('/api/ngos/'+ids.org).set(f.headers(token)).send({ownerId:ids.ngo2})).status).toBe(400);
 });
 it('blocks volunteer accessing others and protected role endpoints',async()=>{
  const token=f.getToken(ids.volunteer);
  expect((await request(f.app).get('/api/volunteers/'+ids.donor).set(f.headers(token))).status).toBe(403);
  expect((await request(f.app).get('/api/donors/'+ids.donor).set(f.headers(token))).status).toBe(403);
  expect((await request(f.app).get('/api/admin/verifications').set(f.headers(token))).status).toBe(403);
  expect(f.writes).toEqual([]);
 });
 it('allows volunteer to update only their availability',async()=>{
  const token=f.getToken(ids.volunteer);
  expect((await request(f.app).patch('/api/volunteers/'+ids.volunteer).set(f.headers(token)).send({availability:true})).status).toBe(200);
  expect((await request(f.app).patch('/api/volunteers/'+ids.volunteer).set(f.headers(token)).send({role:'ADMIN'})).status).toBe(400);
 });
 it('denies all nonadmin verification decisions',async()=>{
  for(const id of [ids.donor,ids.ngo,ids.volunteer]){
   const token=f.getToken(id);
   expect((await request(f.app).post('/api/admin/verifications/'+ids.verification+'/decision').set(f.headers(token)).send({decision:'APPROVED',notes:'Verified'})).status).toBe(403);
  }
  expect(f.writes).toEqual([]);
 });
 it('lets admin review and decide, while rejecting tampered reviewer identity',async()=>{
  const token=f.getToken(ids.admin);
  expect((await request(f.app).get('/api/admin/verifications').set(f.headers(token))).status).toBe(200);
  expect((await request(f.app).post('/api/admin/verifications/'+ids.verification+'/decision').set(f.headers(token)).send({decision:'APPROVED',notes:'Valid documents',reviewerId:ids.donor})).status).toBe(400);
  expect(f.writes).toEqual([]);
  const r=await request(f.app).post('/api/admin/verifications/'+ids.verification+'/decision').set(f.headers(token)).send({decision:'APPROVED',notes:'Verified documents'});
  expect(r.status).toBe(200);expect(f.writes).toEqual(['verification']);
  expect((await request(f.app).post('/api/admin/verifications/'+ids.verification+'/decision').set(f.headers(token)).send({decision:'REJECTED',notes:'Invalid documents'})).status).toBe(409);
 });
 it('blocks an administrator from reviewing their own verification',async()=>{
  f.record.subjectOwnerId=ids.admin;
  const token=f.getToken(ids.admin);
  expect((await request(f.app).post('/api/admin/verifications/'+ids.verification+'/decision').set(f.headers(token)).send({decision:'APPROVED',notes:'Self review'})).status).toBe(403);
  expect(f.writes).toEqual([]);
 });
 it('does not expose nonexistent donation or rescue endpoints',async()=>{
  const token=f.getToken(ids.ngo);
  expect((await request(f.app).patch('/api/donations/'+ids.donor).set(f.headers(token)).send({role:'ADMIN'})).status).toBe(404);
  expect((await request(f.app).get('/api/rescues/'+ids.donor).set(f.headers(token))).status).toBe(404);
  expect(f.writes).toEqual([]);
 });
});

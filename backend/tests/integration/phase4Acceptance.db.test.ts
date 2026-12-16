import {afterAll,beforeAll,describe,expect,it} from 'vitest';
import request from 'supertest';
import {randomUUID} from 'node:crypto';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import bcrypt from 'bcrypt';
import {prisma} from '../../src/infrastructure/database/prisma/client.js';
import {createApp} from '../../src/app.js';
import {RegisterUser} from '../../src/application/use-cases/RegisterUser.js';
import {LoginUser} from '../../src/application/use-cases/LoginUser.js';
import {LogoutUser} from '../../src/application/use-cases/LogoutUser.js';
import {GetCurrentUser} from '../../src/application/use-cases/GetCurrentUser.js';
import {RequestPasswordReset} from '../../src/application/use-cases/RequestPasswordReset.js';
import {ResetPassword} from '../../src/application/use-cases/ResetPassword.js';
import {AuthorizeResources} from '../../src/application/use-cases/AuthorizeResources.js';
import {ManageProfiles} from '../../src/application/use-cases/ManageProfiles.js';
import {ManageVerification} from '../../src/application/use-cases/ManageVerification.js';
import {PrismaUserRepository} from '../../src/infrastructure/database/repositories/PrismaUserRepository.js';
import {PrismaAuthRepository} from '../../src/infrastructure/database/repositories/PrismaAuthRepository.js';
import {PrismaAuthorizationRepository} from '../../src/infrastructure/database/repositories/PrismaAuthorizationRepository.js';
import {PrismaProfileRepository} from '../../src/infrastructure/database/repositories/PrismaProfileRepository.js';
import {PrismaVerificationRepository} from '../../src/infrastructure/database/repositories/PrismaVerificationRepository.js';
import {LocalVerificationStorage} from '../../src/infrastructure/files/LocalVerificationStorage.js';
import {DevResetLinkSink} from '../../src/infrastructure/auth/DevResetLinkSink.js';
import {JwtTokenIssuer} from '../../src/infrastructure/auth/JwtTokenIssuer.js';
import {bootstrapFirstAdmin} from '../../src/infrastructure/auth/bootstrapFirstAdmin.js';

const run=process.env.DATABASE_URL!==undefined&&process.env.ADMIN_BOOTSTRAP_EMAIL!==undefined;
describe.skipIf(!run)('Phase 4 HTTP → application → Prisma → PostgreSQL acceptance',()=>{
 const identity=randomUUID(),password='Strong-PhaseFour1!',newPassword='Even-Stronger-PhaseFour2!';
 const users:{id:string;email:string;role:'DONOR'|'NGO'|'VOLUNTEER'|'ADMIN';token?:string;verificationId?:string}[]=[];
 const anon={fullName:'Phase4 Tester',phone:'+923001234567',password,confirmPassword:password};
 const organization={name:'Phase4 Food Collective',contactPerson:'Phase4 Coordinator',contactPhone:'+923001234567',address:'Sector F Test Street',city:'Islamabad',registrationNumber:'E2E-TEST'};
 let directory='',app:ReturnType<typeof createApp>;
 const authHeader=(token:string)=>({Authorization:`Bearer ${token}`});
 const created=(role:'DONOR'|'NGO'|'VOLUNTEER')=>users.find(x=>x.role===role)!;
 async function register(role:'DONOR'|'NGO'|'VOLUNTEER',extra:Record<string,unknown>={}){
  const email=`phase4-${role.toLowerCase()}-${identity}@example.invalid`;
  const result=await request(app).post('/api/auth/register').send({...anon,email,role,...extra});
  expect(result.status).toBe(201);
  expect(JSON.stringify(result.body)).not.toContain('passwordHash');
  users.push({id:result.body.data.id as string,email,role});
  const raw=await prisma.user.findUniqueOrThrow({where:{id:result.body.data.id}});
  expect(raw.passwordHash).not.toBe(password);
  expect(await bcrypt.compare(password,raw.passwordHash)).toBe(true);
  return created(role);
 }
 async function login(person:{email:string;role:string;token?:string},pass=password){
  const res=await request(app).post('/api/auth/login').send({email:person.email.toUpperCase(),password:pass});
  expect(res.status).toBe(200);
  expect(res.body.data.user.role).toBe(person.role);
  expect(res.body.data.user.passwordHash).toBeUndefined();
  person.token=res.body.data.accessToken;
  return person.token!;
 }
 beforeAll(async()=>{
  directory=await mkdtemp(join(tmpdir(),'bakhsh-phase4-'));
  const usersRepo=new PrismaUserRepository(),sessions=new PrismaAuthRepository(),tokens=new JwtTokenIssuer(process.env.JWT_SECRET??'long-test-only-fallback-secret-is-more-than-32-characters','1h');
  app=createApp({FRONTEND_URL:'http://127.0.0.1:5173'},{
   registerUser:new RegisterUser(usersRepo),sessions,tokens,
   authorization:new AuthorizeResources(new PrismaAuthorizationRepository()),
   profiles:new ManageProfiles(new PrismaProfileRepository()),
   verification:new ManageVerification(new PrismaVerificationRepository(),new LocalVerificationStorage(directory)),
   auth:{
    login:new LoginUser(usersRepo,sessions,tokens),
    logout:new LogoutUser(sessions),
    current:new GetCurrentUser(sessions),
    forgot:new RequestPasswordReset(usersRepo,sessions,new DevResetLinkSink('http://localhost:5173')),
    reset:new ResetPassword(sessions),
   },
  });
 });
 afterAll(async()=>{
  // Only explicitly created test-fixture data are removed; existing data is untouched.
  const ids=users.filter(u=>u.role!=='ADMIN').map(u=>u.id);
  const adminId=users.find(u=>u.role==='ADMIN')?.id;
  const verificationIds=await prisma.verification.findMany({where:{OR:[{userId:{in:ids}},{organization:{ownerId:{in:ids}}}]},select:{id:true}}).then(v=>v.map(x=>x.id));
  if(verificationIds.length){
   await prisma.verificationDocument.deleteMany({where:{verificationId:{in:verificationIds}}});
   await prisma.verificationSubmissionEvent.deleteMany({where:{verificationId:{in:verificationIds}}});
   await prisma.verificationAudit.deleteMany({where:{verificationId:{in:verificationIds}}});
   await prisma.verification.deleteMany({where:{id:{in:verificationIds}}});
  }
  if(ids.length){
   await prisma.organization.deleteMany({where:{ownerId:{in:ids}}});
   await prisma.volunteerProfile.deleteMany({where:{userId:{in:ids}}});
   await prisma.passwordResetToken.deleteMany({where:{userId:{in:ids}}});
   await prisma.authSession.deleteMany({where:{userId:{in:ids}}});
   await prisma.user.deleteMany({where:{id:{in:ids}}});
  }
  if(adminId)await prisma.authSession.deleteMany({where:{userId:adminId}});
  if(directory)await rm(directory,{recursive:true,force:true});
  // Keep the explicitly bootstrapped CI admin: this test does not delete administrator data.
 });
 it('A: donor registration, login, own profile/edit, verification, logout and revoked token',async()=>{
  const donor=await register('DONOR',{donorKind:'INDIVIDUAL'});
  const token=await login(donor);
  const profile=await request(app).get('/api/profiles/me').set(authHeader(token));
  expect(profile.status).toBe(200);expect(profile.body.data.donorType).toBe('INDIVIDUAL');
  expect(profile.body.data.organization).toBeNull();
  const changed=await request(app).patch('/api/profiles/me').set(authHeader(token)).send({fullName:'Audited Donor',city:'Islamabad'});
  expect(changed.status).toBe(200);expect(changed.body.data.user.fullName).toBe('Audited Donor');
  const roleAttack=await request(app).patch('/api/profiles/me').set(authHeader(token)).send({role:'ADMIN'});
  expect(roleAttack.status).toBe(400);
  const submit=await request(app).post('/api/verifications/me').set(authHeader(token)).send({supportingText:'Identity document and donation details provided'});
  expect(submit.status).toBe(201);donor.verificationId=submit.body.data.id;
  const file=Buffer.from('%PDF-1.7\nPhase 4 test document\n%%EOF');
  const uploaded=await request(app).post('/api/verifications/me/documents').set(authHeader(token)).attach('document',file,{filename:'verification.pdf',contentType:'application/pdf'});
  expect(uploaded.status).toBe(201);
  const documentId=uploaded.body.data.id as string;
  expect((await request(app).get(`/api/verifications/${donor.verificationId}/documents/${documentId}`)).status).toBe(401);
  const downloaded=await request(app).get(`/api/verifications/${donor.verificationId}/documents/${documentId}`).set(authHeader(token));
  expect(downloaded.status).toBe(200);expect(downloaded.headers['cache-control']).toBe('no-store');
  expect((await request(app).post('/api/auth/logout').set(authHeader(token)).send({})).status).toBe(204);
  expect((await request(app).get('/api/profiles/me').set(authHeader(token))).status).toBe(401);
 });
 it('B: NGO organization register, login, profile edit, verification status and logout',async()=>{
  const ngo=await register('NGO',{organization});
  const token=await login(ngo);
  const profile=await request(app).get('/api/profiles/me').set(authHeader(token));
  expect(profile.status).toBe(200);expect(profile.body.data.organization.name).toBe(organization.name);
  const change=await request(app).patch('/api/profiles/me').set(authHeader(token)).send({organization:{city:'Rawalpindi',name:'Audited Food Collective'}});
  expect(change.status).toBe(200);expect(change.body.data.organization.city).toBe('Rawalpindi');
  expect((await request(app).patch('/api/profiles/me').set(authHeader(token)).send({organization:{ownerId:created('DONOR').id}})).status).toBe(400);
  const submit=await request(app).post('/api/verifications/me').set(authHeader(token)).send({supportingText:'NGO legal registration and receiving location supplied'});
  expect(submit.status).toBe(201);ngo.verificationId=submit.body.data.id;
  expect(submit.body.data.organizationId).toBeTruthy();
  const status=await request(app).get('/api/verifications/me').set(authHeader(token));
  expect(status.status).toBe(200);expect(status.body.data.verification.status).toBe('PENDING');
  expect((await request(app).post('/api/auth/logout').set(authHeader(token)).send({})).status).toBe(204);
 });
 it('C: volunteer registration, update, verification, forbidden self-approval and logout',async()=>{
  const volunteer=await register('VOLUNTEER');
  const token=await login(volunteer);
  const profile=await request(app).get('/api/profiles/me').set(authHeader(token));
  expect(profile.status).toBe(200);expect(profile.body.data.volunteer).not.toBeNull();
  const update=await request(app).patch('/api/profiles/me').set(authHeader(token)).send({volunteer:{availability:true,vehicleType:'Bicycle'},address:'Sector A Islamabad'});
  expect(update.status).toBe(200);expect(update.body.data.volunteer.availability).toBe(true);
  const submit=await request(app).post('/api/verifications/me').set(authHeader(token)).send({supportingText:'Volunteer identity and availability verification'});
  expect(submit.status).toBe(201);volunteer.verificationId=submit.body.data.id;
  const tryApprove=await request(app).post(`/api/admin/verifications/${volunteer.verificationId}/decision`).set(authHeader(token)).send({decision:'APPROVED',notes:'Self approval attempt'});
  expect(tryApprove.status).toBe(403);
  const verification=await prisma.verification.findUniqueOrThrow({where:{id:volunteer.verificationId}});
  expect(verification.status).toBe('PENDING');
  expect((await request(app).post('/api/auth/logout').set(authHeader(token)).send({})).status).toBe(204);
 });
 it('D: controlled bootstrap administrator login, review, decisions, history and logout',async()=>{
  const email=process.env.ADMIN_BOOTSTRAP_EMAIL!,pass=process.env.ADMIN_BOOTSTRAP_PASSWORD!;
  const admin={id:'',email,role:'ADMIN' as const,token:''};
  const token=await login(admin,pass);
  admin.id=(await request(app).get('/api/auth/me').set(authHeader(token))).body.data.id;
  users.push(admin);
  await expect(bootstrapFirstAdmin(prisma,{email:`phase4-second-${identity}@example.invalid`,fullName:'Second Admin',phone:'+923001234567',password})).rejects.toThrow(/administrator already exists/);
  const list=await request(app).get('/api/admin/verifications').set(authHeader(token));
  expect(list.status).toBe(200);
  const ngo=created('NGO');
  const info=await request(app).get(`/api/admin/verifications/${ngo.verificationId}`).set(authHeader(token));
  expect(info.status).toBe(200);
  const donor=created('DONOR');
  const more=await request(app).post(`/api/admin/verifications/${ngo.verificationId}/decision`).set(authHeader(token)).send({decision:'NEEDS_INFO',notes:'Please provide a newer registration document'});
  expect(more.status).toBe(200);
  const newNgoToken=await login(ngo);
  const resubmit=await request(app).post('/api/verifications/me').set(authHeader(newNgoToken)).send({supportingText:'Updated registration information and current documents'});
  expect(resubmit.status).toBe(201);
  const approve=await request(app).post(`/api/admin/verifications/${ngo.verificationId}/decision`).set(authHeader(token)).send({decision:'APPROVED',notes:'Updated documents verified'});
  expect(approve.status).toBe(200);
  const reject=await request(app).post(`/api/admin/verifications/${donor.verificationId}/decision`).set(authHeader(token)).send({decision:'REJECTED',notes:'Identification could not be verified'});
  expect(reject.status).toBe(200);
  const review=await request(app).get(`/api/admin/verifications/${ngo.verificationId}`).set(authHeader(token));
  expect(review.body.data.submissions).toHaveLength(2);
  expect(review.body.data.decisions).toHaveLength(2);
  expect(review.body.data.decisions[1].reviewerId).toBe(admin.id);
  expect(review.body.data.decisions[1].createdAt).toBeTruthy();
  expect(review.body.data.decisions[1].notes).toBe('Updated documents verified');
  const ngoDecision=await request(app).post(`/api/admin/verifications/${ngo.verificationId}/decision`).set(authHeader(newNgoToken)).send({decision:'APPROVED',notes:'Attempt takeover'});
  expect(ngoDecision.status).toBe(403);
  const rawAudit=await prisma.verificationAudit.findMany({where:{verificationId:ngo.verificationId}});
  expect(rawAudit).toHaveLength(2);
  expect((await request(app).post('/api/auth/logout').set(authHeader(token)).send({})).status).toBe(204);
  expect((await request(app).get('/api/admin/verifications').set(authHeader(token))).status).toBe(401);
 });
 it('E: local reset link, single-use reset, old password invalid, new login valid',async()=>{
  const volunteer=created('VOLUNTEER');
  const unknown=await request(app).post('/api/auth/forgot-password').send({email:`unknown-${identity}@example.invalid`});
  const known=await request(app).post('/api/auth/forgot-password').send({email:volunteer.email});
  expect(unknown.status).toBe(200);expect(known.status).toBe(200);
  expect(unknown.body).toEqual(known.body);
  expect(JSON.stringify(known.body)).not.toContain('token');
  const raw=JSON.parse(await readFile(join(process.cwd(),'.local','password-reset-link.json'),'utf8')) as {email:string;url:string};
  expect(raw.email).toBe(volunteer.email);
  const token=new URL(raw.url).searchParams.get('token');
  expect(token).toMatch(/^[a-f0-9]{64}$/);
  const reset=await request(app).post('/api/auth/reset-password').send({token,password:newPassword,confirmPassword:newPassword});
  expect(reset.status).toBe(200);
  expect((await request(app).post('/api/auth/reset-password').send({token,password:newPassword,confirmPassword:newPassword})).status).toBe(400);
  expect((await request(app).post('/api/auth/login').send({email:volunteer.email,password})).status).toBe(401);
  const logged=await request(app).post('/api/auth/login').send({email:volunteer.email,password:newPassword});
  expect(logged.status).toBe(200);
  expect((await request(app).get('/api/auth/me').set(authHeader(logged.body.data.accessToken))).status).toBe(200);
 });
});

import {afterAll,beforeAll,describe,expect,it} from 'vitest';
import request from 'supertest';
import {randomUUID} from 'node:crypto';
import {prisma} from '../../src/infrastructure/database/prisma/client.js';
import {PrismaAuthRepository} from '../../src/infrastructure/database/repositories/PrismaAuthRepository.js';
import {PrismaUserRepository} from '../../src/infrastructure/database/repositories/PrismaUserRepository.js';
import {PrismaDonorDashboardRepository} from '../../src/infrastructure/database/repositories/PrismaDonorDashboardRepository.js';
import {JwtTokenIssuer} from '../../src/infrastructure/auth/JwtTokenIssuer.js';
import {RegisterUser} from '../../src/application/use-cases/RegisterUser.js';
import {GetDonorDashboard} from '../../src/application/use-cases/GetDonorDashboard.js';
import {createApp} from '../../src/app.js';

describe.skipIf(!process.env.DATABASE_URL)('Donor dashboard HTTP and PostgreSQL integration',()=>{
 const donorA=randomUUID(),donorB=randomUUID(),emptyDonor=randomUUID(),ngo=randomUUID();
 const ids=[donorA,donorB,emptyDonor,ngo];
 const sessions=new PrismaAuthRepository();
 const issuer=new JwtTokenIssuer('test-only-donor-dashboard-secret-more-than-32-chars','1h');
 const app=createApp({FRONTEND_URL:'http://localhost:5173'},{
  registerUser:new RegisterUser(new PrismaUserRepository()),
  tokens:issuer,sessions,
  donorDashboard:new GetDonorDashboard(new PrismaDonorDashboardRepository()),
 });
 const tokens=new Map<string,string>();
 const future=new Date(Date.now()+3*24*60*60*1000);
 const soon=new Date(Date.now()+2*60*60*1000);
 const expired=new Date(Date.now()-60*60*1000);
 const records:{id:string;donorId:string}[]=[];
 const eventIds:string[]=[];
 const makeDonation=async(donorId:string,status:'DRAFT'|'PENDING_REVIEW'|'AVAILABLE'|'ALLOCATED'|'COMPLETED'|'CANCELLED'|'REJECTED'|'EXPIRED',safeUseBy:Date|null=null,title:string=status)=>{
  const d=await prisma.donation.create({data:{donorId,status,title,safeUseBy}});
  records.push({id:d.id,donorId});
  return d;
 };
 beforeAll(async()=>{
  for(const [id,role] of [[donorA,'DONOR'],[donorB,'DONOR'],[emptyDonor,'DONOR'],[ngo,'NGO']] as const){
   await prisma.user.create({data:{id,email:`dashboard-${id}@bakhsh.invalid`,fullName:'Dashboard Tester',phone:'+923001234567',passwordHash:'hash-unused',role:{connect:{name:role}}}});
   const sid=randomUUID();
   await sessions.createSession(id,sid,new Date(Date.now()+60*60*1000));
   tokens.set(id,issuer.issue(id,role,sid).accessToken);
  }
  await makeDonation(donorA,'DRAFT');
  await makeDonation(donorA,'PENDING_REVIEW');
  const available=await makeDonation(donorA,'AVAILABLE',future,'Fresh meals');
  await makeDonation(donorA,'AVAILABLE',expired,'Past safe use');
  await makeDonation(donorA,'AVAILABLE',null,'Deadline missing');
  await makeDonation(donorA,'AVAILABLE',soon,'Urgent meals');
  await makeDonation(donorA,'ALLOCATED');
  await makeDonation(donorA,'COMPLETED');
  await makeDonation(donorA,'CANCELLED');
  await makeDonation(donorA,'REJECTED');
  await makeDonation(donorA,'EXPIRED');
  const other=await makeDonation(donorB,'AVAILABLE',future,'Another donor private');
  for(const [donation,type,actorId,hoursAgo] of [[available,'CREATED',donorA,3],[available,'PUBLISHED',donorA,1],[other,'CREATED',donorB,2]] as const){
   const e=await prisma.donationEvent.create({data:{donationId:donation.id,type,actorId,occurredAt:new Date(Date.now()-hoursAgo*60*60*1000)}});
   eventIds.push(e.id);
  }
 });
 afterAll(async()=>{
  if(eventIds.length)await prisma.donationEvent.deleteMany({where:{id:{in:eventIds}}});
  if(records.length)await prisma.donation.deleteMany({where:{id:{in:records.map(r=>r.id)}}});
  await prisma.authSession.deleteMany({where:{userId:{in:ids}}});
  await prisma.user.deleteMany({where:{id:{in:ids}}});
 });
 const get=(id:string)=>request(app).get('/api/donors/dashboard').set('Authorization',`Bearer ${tokens.get(id)}`);
 it('shows an empty donor account without fabricated activity',async()=>{
  const res=await get(emptyDonor);
  expect(res.status).toBe(200);
  expect(res.body.data).toEqual({stats:{total:0,available:0,allocated:0,completed:0},actions:[],recentActivity:[]});
 });
 it('counts actual statuses and excludes missing/expired safe-use deadlines from available',async()=>{
  const res=await get(donorA);
  expect(res.status).toBe(200);
  expect(res.body.data.stats).toEqual({total:11,available:2,allocated:1,completed:1});
  expect(res.body.data.actions.map((a:{kind:string})=>a.kind)).toEqual(expect.arrayContaining(['COMPLETE_DETAILS','AWAITING_REVIEW','MISSING_DEADLINE','SAFE_USE_DEADLINE']));
  expect(res.body.data.actions.some((a:{title:string})=>a.title==='Past safe use')).toBe(false);
 });
 it('displays only persisted events in most-recent-first order',async()=>{
  const res=await get(donorA);
  expect(res.body.data.recentActivity).toHaveLength(2);
  expect(res.body.data.recentActivity.map((a:{type:string})=>a.type)).toEqual(['PUBLISHED','CREATED']);
  expect(res.body.data.recentActivity.every((a:{donationTitle:string})=>a.donationTitle==='Fresh meals')).toBe(true);
 });
 it('isolates two donors even when events are written by another actor',async()=>{
  const first=await get(donorA),second=await get(donorB);
  expect(first.body.data.stats.total).toBe(11);
  expect(second.body.data.stats).toEqual({total:1,available:1,allocated:0,completed:0});
  expect(second.body.data.recentActivity).toHaveLength(1);
  expect(first.body.data.recentActivity.some((a:{donationTitle:string})=>a.donationTitle==='Another donor private')).toBe(false);
 });
 it('requires authentication and rejects an invalid token',async()=>{
  expect((await request(app).get('/api/donors/dashboard')).status).toBe(401);
  expect((await request(app).get('/api/donors/dashboard').set('Authorization','Bearer invalid')).status).toBe(401);
 });
 it('rejects NGO access and ignores donor IDs in the query string',async()=>{
  expect((await get(ngo)).status).toBe(403);
  const res=await request(app).get(`/api/donors/dashboard?donorId=${donorB}`).set('Authorization',`Bearer ${tokens.get(donorA)}`);
  expect(res.status).toBe(200);
  expect(res.body.data.stats.total).toBe(11);
 });
});

import {beforeAll,afterAll,describe,it,expect} from 'vitest';
import request from 'supertest';
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {prisma} from '../../src/infrastructure/database/prisma/client.js';
import {createApp} from '../../src/app.js';
import {RegisterUser} from '../../src/application/use-cases/RegisterUser.js';
import {PrismaUserRepository} from '../../src/infrastructure/database/repositories/PrismaUserRepository.js';
import {PrismaAuthRepository} from '../../src/infrastructure/database/repositories/PrismaAuthRepository.js';
import {PrismaDonationDraftRepository} from '../../src/infrastructure/database/repositories/PrismaDonationDraftRepository.js';
import {LocalDonationImageStorage} from '../../src/infrastructure/files/LocalDonationImageStorage.js';
import {ManageDonationDraft} from '../../src/application/use-cases/ManageDonationDraft.js';
import {ManageDonationSchedule} from '../../src/application/use-cases/ManageDonationSchedule.js';
import {JwtTokenIssuer} from '../../src/infrastructure/auth/JwtTokenIssuer.js';

describe.skipIf(!process.env.DATABASE_URL)('Food safety and pickup — authenticated HTTP + PostgreSQL',()=>{
 const a=randomUUID(),b=randomUUID(),ngo=randomUUID(),ids=[a,b,ngo];
 const sessions=new PrismaAuthRepository(),tokens=new JwtTokenIssuer('phase5-schedule-integration-secret-long-enough','1h');
 const headers=new Map<string,string>();
 let id='',folder='',app:ReturnType<typeof createApp>;
 const future=(hours:number)=>new Date(Date.now()+hours*3600000).toISOString().replace('Z','+00:00');
 const food={foodName:'Rice and lentils',foodCategory:'COOKED_MEALS',description:null,quantity:20,unit:'PORTIONS',dietaryType:'VEGETARIAN',dietaryDetails:null,allergens:['Wheat']};
 const safety=()=>({
  preparedAt:future(-1),safeUseBy:future(48),
  storageCondition:'REFRIGERATED',storageDetails:'Cold storage since preparation',
  packagingCondition:'SEALED',packagingDetails:'Food-grade containers',handlingConfirmed:true,
 });
 const pickup=()=>({
  pickupLocation:'Reception desk',city:'Islamabad',address:'Building 2, Street 3, Islamabad',
  pickupStartAt:future(2),pickupEndAt:future(4),
  contactPerson:'Food coordinator',contactPhone:'+923001234567',instructions:'Use entrance 2',
 });
 const patch=(userId:string,kind:'food-safety'|'pickup',body:object)=>
  request(app).patch(`/api/donations/${id}/${kind}`).set('Authorization',headers.get(userId)!).send(body);
 beforeAll(async()=>{
  folder=await mkdtemp(join(tmpdir(),'bakhsh-schedule-'));
  const repository=new PrismaDonationDraftRepository();
  app=createApp({FRONTEND_URL:'http://localhost:5173'},{
   registerUser:new RegisterUser(new PrismaUserRepository()),sessions,tokens,
   donationDrafts:new ManageDonationDraft(repository,new LocalDonationImageStorage(folder)),
   donationSchedule:new ManageDonationSchedule(repository),
  });
  for(const [userId,role] of [[a,'DONOR'],[b,'DONOR'],[ngo,'NGO']] as const){
   await prisma.user.create({data:{id:userId,email:`schedule-${userId}@bakhsh.invalid`,fullName:'Schedule Test',phone:'+923001234567',passwordHash:'unused',role:{connect:{name:role}}}});
   const sid=randomUUID();
   await sessions.createSession(userId,sid,new Date(Date.now()+3600000));
   headers.set(userId,`Bearer ${tokens.issue(userId,role,sid).accessToken}`);
  }
  const created=await request(app).post('/api/donations/drafts').set('Authorization',headers.get(a)!).send(food);
  expect(created.status).toBe(201);id=created.body.data.id;
 });
 afterAll(async()=>{
  await prisma.donationEvent.deleteMany({where:{donation:{donorId:{in:ids}}}});
  await prisma.donation.deleteMany({where:{donorId:{in:ids}}});
  await prisma.authSession.deleteMany({where:{userId:{in:ids}}});
  await prisma.user.deleteMany({where:{id:{in:ids}}});
  if(folder)await rm(folder,{recursive:true,force:true});
 });
 it('rejects missing/invalid timestamps, deadline before preparation and missing declaration',async()=>{
  for(const changes of [
   {preparedAt:'2030-02-30T12:00:00+05:00'},
   {preparedAt:'not-a-date'},
   {preparedAt:future(70)},
   {safeUseBy:future(-2)},
   {handlingConfirmed:false},
   {storageCondition:'OTHER',storageDetails:null},
  ]){
   const r=await patch(a,'food-safety',{...safety(),...changes});
   expect(r.status).toBe(400);
  }
  expect((await prisma.donation.findUniqueOrThrow({where:{id}})).preparedAt).toBeNull();
 });
 it('persists donor declaration and UTC timestamps on the same draft',async()=>{
  const input=safety();
  const result=await patch(a,'food-safety',input);
  expect(result.status).toBe(200);
  expect(result.body.data.id).toBe(id);
  expect(result.body.data.status).toBe('DRAFT');
  expect(result.body.data.foodSafety.storageCondition).toBe('REFRIGERATED');
  expect(result.body.data.foodSafety.handlingDeclaredAt).toBeTruthy();
  const db=await prisma.donation.findUniqueOrThrow({where:{id}});
  expect(db.preparedAt?.toISOString()).toBe(new Date(input.preparedAt).toISOString());
  expect(db.preparedOffsetMinutes).toBe(0);
  expect(db.safeUseOffsetMinutes).toBe(0);
  expect(db.safeUseBy?.toISOString()).toBe(new Date(input.safeUseBy).toISOString());
 });
 it('rejects pickup before preparation, expired window, invalid end, after deadline and missing contact',async()=>{
  const current=pickup();
  const cases=[
   {...current,pickupEndAt:current.pickupStartAt},
   {...current,pickupEndAt:future(-1)},
   {...current,pickupStartAt:future(-3)},
   {...current,pickupEndAt:future(55)},
   {...current,pickupLocation:''},
   {...current,contactPerson:''},
   {...current,contactPhone:'1234'},
  ];
  for(const item of cases)expect((await patch(a,'pickup',item)).status).toBe(400);
  expect((await prisma.donation.findUniqueOrThrow({where:{id}})).pickupStartAt).toBeNull();
 });
 it('saves pickup to the same draft, reopens it and preserves food details',async()=>{
  const values=pickup();
  const result=await patch(a,'pickup',values);
  expect(result.status).toBe(200);
  expect(result.body.data.id).toBe(id);
  expect(result.body.data.status).toBe('DRAFT');
  expect(result.body.data.foodName).toBe(food.foodName);
  expect(result.body.data.pickup.pickupLocation).toBe('Reception desk');
  const reopened=await request(app).get(`/api/donations/${id}`).set('Authorization',headers.get(a)!);
  expect(reopened.status).toBe(200);
  expect(reopened.body.data.foodSafety).not.toBeNull();
  expect(reopened.body.data.pickup.pickupEndAt).toBe(values.pickupEndAt);
  expect((await prisma.donation.findUniqueOrThrow({where:{id}})).pickupEndAt?.toISOString()).toBe(new Date(values.pickupEndAt).toISOString());
 });
 it('edits prior steps without losing pickup, rejects a conflicting safety change',async()=>{
  const good=await patch(a,'food-safety',{...safety(),storageDetails:'Updated cold chain'});
  expect(good.status).toBe(200);
  expect(good.body.data.pickup.pickupLocation).toBe('Reception desk');
  const invalid=await patch(a,'food-safety',{...safety(),safeUseBy:future(1)});
  expect(invalid.status).toBe(400);
  const still=await request(app).get(`/api/donations/${id}`).set('Authorization',headers.get(a)!);
  expect(still.body.data.pickup).not.toBeNull();
  expect(still.body.data.foodSafety.storageDetails).toBe('Updated cold chain');
 });
 it('denies another donor, NGO, unauthenticated callers and role manipulation',async()=>{
  expect((await request(app).patch(`/api/donations/${id}/pickup`).send(pickup())).status).toBe(401);
  expect((await patch(ngo,'pickup',pickup())).status).toBe(403);
  expect((await patch(b,'pickup',pickup())).status).toBe(404);
  expect((await patch(b,'food-safety',safety())).status).toBe(404);
  expect((await patch(a,'pickup',{...pickup(),donorId:b})).status).toBe(400);
  const saved=await prisma.donation.findUniqueOrThrow({where:{id}});
  expect(saved.donorId).toBe(a);
  expect(saved.status).toBe('DRAFT');
 });
});

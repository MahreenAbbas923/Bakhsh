import {afterAll,beforeAll,describe,expect,it} from 'vitest';
import {randomUUID} from 'node:crypto';
import request from 'supertest';
import {Prisma} from '@prisma/client';
import {createApp} from '../../src/app.js';
import {prisma} from '../../src/infrastructure/database/prisma/client.js';
import {RegisterUser} from '../../src/application/use-cases/RegisterUser.js';
import {PrismaUserRepository} from '../../src/infrastructure/database/repositories/PrismaUserRepository.js';
import {PrismaAuthRepository} from '../../src/infrastructure/database/repositories/PrismaAuthRepository.js';
import {JwtTokenIssuer} from '../../src/infrastructure/auth/JwtTokenIssuer.js';
import {PrismaDonationPublicationRepository} from '../../src/infrastructure/database/repositories/PrismaDonationPublicationRepository.js';
import {PublishDonation} from '../../src/application/use-cases/PublishDonation.js';
import {PrismaDonationManagementRepository} from '../../src/infrastructure/database/repositories/PrismaDonationManagementRepository.js';
import {ManageDonorDonations} from '../../src/application/use-cases/ManageDonorDonations.js';
import {PrismaAuthorizationRepository} from '../../src/infrastructure/database/repositories/PrismaAuthorizationRepository.js';

describe.skipIf(!process.env.DATABASE_URL)('Donor donation management and immutable passport',()=>{
 const donor=randomUUID(),other=randomUUID(),ngo=randomUUID(),admin=randomUUID(),ids=[donor,other,ngo,admin];
 const sessions=new PrismaAuthRepository(),tokens=new JwtTokenIssuer('donation-management-integration-secret-strong-1234','1h');
 const headers=new Map<string,string>();
 const repository=new PrismaDonationManagementRepository();
 const app=createApp({FRONTEND_URL:'http://localhost:5173'},{
  registerUser:new RegisterUser(new PrismaUserRepository()),sessions,tokens,
  donationManagement:new ManageDonorDonations(repository),
  donationPublication:new PublishDonation(new PrismaDonationPublicationRepository()),
 });
 let verificationId='';
 const future=(hours:number)=>new Date(Date.now()+hours*3600000);
 const make=async(userId:string,status:'DRAFT'|'AVAILABLE'|'ALLOCATED'|'COMPLETED'|'CANCELLED'|'EXPIRED'='DRAFT',name='Surplus rice')=>prisma.donation.create({data:{donorId:userId,title:name,status}});
 const full=async()=>prisma.donation.create({data:{
  donorId:donor,title:'Sealed rice meals',status:'DRAFT',foodCategory:'COOKED_MEALS',
  quantity:new Prisma.Decimal('12.500'),unit:'PORTIONS',
  dietaryType:'VEGETARIAN',allergenDisclosure:'NONE_KNOWN',allergens:[],
  preparedAt:future(-2),safeUseBy:future(48),storageCondition:'REFRIGERATED',packagingCondition:'SEALED',
  handlingDeclaredAt:future(-1),pickupLocation:'Community gate',pickupCity:'Islamabad',
  pickupAddress:'Street 2, F-8, Islamabad',pickupStartAt:future(2),pickupEndAt:future(4),
  pickupContactPerson:'Food coordinator',pickupContactPhone:'+923001234567',
 }});
 const get=(userId:string,url:string)=>request(app).get(url).set('Authorization',headers.get(userId)!);
 const cancel=(userId:string,id:string,reason='Donor unable to provide collection')=>request(app).post(`/api/donations/${id}/cancel`).set('Authorization',headers.get(userId)!).send({reason});
 beforeAll(async()=>{
  for(const [id,role] of [[donor,'DONOR'],[other,'DONOR'],[ngo,'NGO'],[admin,'ADMIN']] as const){
   await prisma.user.create({data:{id,email:`management-${id}@bakhsh.invalid`,fullName:'Management Donor',phone:'+923001234567',passwordHash:'unused',role:{connect:{name:role}}}});
   const sessionId=randomUUID();
   await sessions.createSession(id,sessionId,future(1));
   headers.set(id,`Bearer ${tokens.issue(id,role,sessionId).accessToken}`);
  }
  const verification=await prisma.verification.create({data:{userId:donor,status:'PENDING',supportingText:'Test donor verified for passport publishing'}});
  verificationId=verification.id;
  expect(await new PrismaAuthorizationRepository().decideVerification(verificationId,admin,'PENDING','APPROVED','Reviewed donor for test')).toBe(true);
 });
 afterAll(async()=>{
  await prisma.donationEvent.deleteMany({where:{donation:{donorId:{in:ids}}}});
  await prisma.foodSafetyPassport.deleteMany({where:{donorId:{in:ids}}});
  await prisma.donation.deleteMany({where:{donorId:{in:ids}}});
  if(verificationId){
   await prisma.verificationAudit.deleteMany({where:{verificationId}});
   await prisma.verification.deleteMany({where:{id:verificationId}});
  }
  await prisma.authSession.deleteMany({where:{userId:{in:ids}}});
  await prisma.user.deleteMany({where:{id:{in:ids}}});
 });
 it('lists and filters only the authenticated donor records; returns no cross-donor details',async()=>{
  const mine=await make(donor,'DRAFT','Fresh spinach'),theirs=await make(other,'DRAFT','Private competitor');
  const list=await get(donor,'/api/donations/mine?status=DRAFT&search=spinach');
  expect(list.status).toBe(200);
  expect(list.body.data.items.some((d:{id:string})=>d.id===mine.id)).toBe(true);
  expect(list.body.data.items.some((d:{id:string})=>d.id===theirs.id)).toBe(false);
  expect(list.body.data.items.every((d:{id:string})=>d.id!==theirs.id)).toBe(true);
  expect((await get(donor,`/api/donations/${theirs.id}/details`)).status).toBe(404);
  expect((await get(ngo,'/api/donations/mine')).status).toBe(403);
  expect((await request(app).get('/api/donations/mine')).status).toBe(401);
  expect((await get(donor,'/api/donations/mine?limit=10000')).status).toBe(400);
 });
 it('cancel draft records atomically with reason and activity, and reject ownership manipulation',async()=>{
  const d=await make(donor);
  expect((await cancel(other,d.id)).status).toBe(404);
  const noReason=await request(app).post(`/api/donations/${d.id}/cancel`).set('Authorization',headers.get(donor)!).send({});
  expect(noReason.status).toBe(400);
  const result=await cancel(donor,d.id);
  expect(result.status).toBe(200);
  expect(result.body.data.donation).toMatchObject({status:'CANCELLED',cancellationReason:'Donor unable to provide collection'});
  expect(result.body.data.canCancel).toBe(false);
  expect(result.body.data.donation.cancelledAt).toBeTruthy();
  const audit=await prisma.donationEvent.findMany({where:{donationId:d.id,type:'CANCELLED'}});
  expect(audit).toHaveLength(1);
  expect(audit[0]?.reason).toBe('Donor unable to provide collection');
  expect((await cancel(donor,d.id)).status).toBe(409);
 });
 it('preserves original passport declarations after cancellation and never fabricates pickup confirmations',async()=>{
  const d=await full();
  const first=await get(donor,`/api/donations/${d.id}/passport`);
  expect(first.status).toBe(404); // unpublished records must never have a passport
  const published=await request(app).post(`/api/donations/${d.id}/publish`).set('Authorization',headers.get(donor)!).send({});
  expect(published.status).toBe(200);
  const passport=await get(donor,`/api/donations/${d.id}/passport`);
  expect(passport.status).toBe(200);
  expect(passport.body.data.snapshot).toMatchObject({source:'DONOR_DECLARATION',independentCertification:false,food:{name:'Sealed rice meals',quantity:'12.5'}});
  expect(passport.body.data.traceability.pickupConfirmation).toBeNull();
  expect(passport.body.data.traceability.deliveryConfirmation).toBeNull();
  expect(passport.body.data.traceability.recipientConfirmation).toBeNull();
  expect((await get(other,`/api/donations/${d.id}/passport`)).status).toBe(404);
  const cancelled=await cancel(donor,d.id,'Food no longer available for pickup');
  expect(cancelled.status).toBe(200);
  const after=await get(donor,`/api/donations/${d.id}/passport`);
  expect(after.body.data.snapshot).toEqual(passport.body.data.snapshot);
  expect(after.body.data.traceability.events.map((e:{type:string})=>e.type)).toEqual(['PUBLISHED','CANCELLED']);
  expect(after.body.data.traceability.events[1].reason).toBe('Food no longer available for pickup');
  expect(await prisma.foodSafetyPassport.count({where:{donationId:d.id}})).toBe(1);
 });
 it('does not cancel allocated or completed records, and does not delete any history',async()=>{
  for(const status of ['ALLOCATED','COMPLETED','EXPIRED'] as const){
   const d=await make(donor,status);
   const rejected=await cancel(donor,d.id);
   expect(rejected.status).toBe(409);
   expect((await prisma.donation.findUniqueOrThrow({where:{id:d.id}})).status).toBe(status);
   expect(await prisma.donationEvent.count({where:{donationId:d.id,type:'CANCELLED'}})).toBe(0);
   expect((await get(donor,`/api/donations/${d.id}/details`)).body.data.canEdit).toBe(false);
  }
 });
 it('cancels AVAILABLE rows with safe-use deadlines, without losing the published passport',async()=>{
  const d=await full();
  expect((await request(app).post(`/api/donations/${d.id}/publish`).set('Authorization',headers.get(donor)!).send({})).status).toBe(200);
  const result=await cancel(donor,d.id);
  expect(result.status).toBe(200);
  expect(result.body.data.passportAvailable).toBe(true);
  expect(result.body.data.allocations.available).toBe(false);
  expect(result.body.data.delivery.available).toBe(false);
  expect((await prisma.donation.findUniqueOrThrow({where:{id:d.id}})).status).toBe('CANCELLED');
 });
});

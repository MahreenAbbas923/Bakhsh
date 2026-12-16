import {afterAll,beforeAll,describe,expect,it} from 'vitest';
import {randomUUID} from 'node:crypto';
import request from 'supertest';
import {Prisma} from '@prisma/client';
import {createApp} from '../../src/app.js';
import {prisma} from '../../src/infrastructure/database/prisma/client.js';
import {PrismaUserRepository} from '../../src/infrastructure/database/repositories/PrismaUserRepository.js';
import {PrismaAuthRepository} from '../../src/infrastructure/database/repositories/PrismaAuthRepository.js';
import {PrismaAuthorizationRepository} from '../../src/infrastructure/database/repositories/PrismaAuthorizationRepository.js';
import {PrismaDonationDraftRepository} from '../../src/infrastructure/database/repositories/PrismaDonationDraftRepository.js';
import {PrismaDonationPublicationRepository} from '../../src/infrastructure/database/repositories/PrismaDonationPublicationRepository.js';
import {JwtTokenIssuer} from '../../src/infrastructure/auth/JwtTokenIssuer.js';
import {RegisterUser} from '../../src/application/use-cases/RegisterUser.js';
import {ManageDonationDraft} from '../../src/application/use-cases/ManageDonationDraft.js';
import {PublishDonation} from '../../src/application/use-cases/PublishDonation.js';
import {LocalDonationImageStorage} from '../../src/infrastructure/files/LocalDonationImageStorage.js';

describe.skipIf(!process.env.DATABASE_URL)('Donation publish & matching eligibility — HTTP + PostgreSQL',()=>{
 const donor=randomUUID(),other=randomUUID(),ngo=randomUUID(),admin=randomUUID(),ids=[donor,other,ngo,admin];
 const sessions=new PrismaAuthRepository(),tokens=new JwtTokenIssuer('donation-publish-integration-strong-secret','1h');
 const publicationRepository=new PrismaDonationPublicationRepository();
 const bearer=new Map<string,string>();
 const app=createApp({FRONTEND_URL:'http://localhost:5173'},{
  registerUser:new RegisterUser(new PrismaUserRepository()),sessions,tokens,
  donationDrafts:new ManageDonationDraft(new PrismaDonationDraftRepository(),new LocalDonationImageStorage()),
  donationPublication:new PublishDonation(publicationRepository),
 });
 let verificationId='';
 const future=(hours:number)=>new Date(Date.now()+hours*3600000);
 const ready=(donorId=donor,overrides:Partial<Prisma.DonationUncheckedCreateInput>={})=>({
  donorId,title:'Ready donation',status:'DRAFT' as const,
  foodCategory:'COOKED_MEALS' as const,description:null,
  quantity:new Prisma.Decimal('12.500'),unit:'PORTIONS' as const,
  dietaryType:'VEGETARIAN' as const,allergens:['Wheat'],allergenDisclosure:'DECLARED' as const,
  preparedAt:future(-1),safeUseBy:future(48),storageCondition:'REFRIGERATED' as const,
  packagingCondition:'SEALED' as const,handlingDeclaredAt:new Date(),
  pickupLocation:'Community center',pickupCity:'Islamabad',pickupAddress:'House 4, Street 3, Islamabad',
  pickupStartAt:future(2),pickupEndAt:future(4),
  pickupContactPerson:'Coordinator',pickupContactPhone:'+923001234567',
  ...overrides,
 });
 const create=async(donorId=donor,overrides:Partial<Prisma.DonationUncheckedCreateInput>={})=>
  prisma.donation.create({data:ready(donorId,overrides)});
 const get=(user:string,id:string)=>request(app).get(`/api/donations/${id}/publication-check`).set('Authorization',bearer.get(user)!);
 const post=(user:string,id:string)=>request(app).post(`/api/donations/${id}/publish`).set('Authorization',bearer.get(user)!).send({});
 beforeAll(async()=>{
  for(const [id,role] of [[donor,'DONOR'],[other,'DONOR'],[ngo,'NGO'],[admin,'ADMIN']] as const){
   await prisma.user.create({data:{id,email:`publishing-${id}@bakhsh.invalid`,fullName:'Publication Tester',phone:'+923001234567',passwordHash:'unused-test-only',role:{connect:{name:role}}}});
   const sid=randomUUID();await sessions.createSession(id,sid,future(1));
   bearer.set(id,`Bearer ${tokens.issue(id,role,sid).accessToken}`);
  }
  const submitted=await prisma.verification.create({data:{userId:donor,status:'PENDING',supportingText:'Verified donor test fixture'}});
  verificationId=submitted.id;
  expect(await new PrismaAuthorizationRepository().decideVerification(verificationId,admin,'PENDING','APPROVED','Donor identity checked')).toBe(true);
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
 it('publishes a complete donor-owned draft and creates exactly one PUBLISHED event',async()=>{
  const d=await create();
  const before=await get(donor,d.id);
  expect(before.status).toBe(200);
  expect(before.body.data).toMatchObject({readyToPublish:true,matchingEligible:false,foodSafetyComplete:true,donorEligible:true});
  const published=await post(donor,d.id);
  expect(published.status).toBe(200);
  expect(published.body.data).toMatchObject({status:'AVAILABLE',readyToPublish:false,matchingEligible:true});
  const db=await prisma.donation.findUniqueOrThrow({where:{id:d.id}});
  expect(db.status).toBe('AVAILABLE');
  const passport=await prisma.foodSafetyPassport.findUniqueOrThrow({where:{donationId:d.id}});
  expect(passport.donorId).toBe(donor);
  expect(passport.snapshot).toMatchObject({source:'DONOR_DECLARATION',independentCertification:false});
  const events=await prisma.donationEvent.findMany({where:{donationId:d.id,type:'PUBLISHED'}});
  expect(events).toHaveLength(1);expect(events[0]?.actorId).toBe(donor);
  expect(await publicationRepository.isMatchingEligible(d.id,new Date())).toBe(true);
  expect(await publicationRepository.isMatchingEligible(d.id,future(55))).toBe(false);
  expect((await post(donor,d.id)).status).toBe(409);
  expect((await request(app).patch(`/api/donations/${d.id}/food-details`).set('Authorization',bearer.get(donor)!).send({
   foodName:'Changed',foodCategory:'COOKED_MEALS',description:null,quantity:10,unit:'PORTIONS',dietaryType:'VEGETARIAN',dietaryDetails:null,allergens:[],
  })).status).toBe(404);
 });
 it('rejects missing food data, safety declaration and pickup details with no status change',async()=>{
  for(const change of [
   {foodCategory:null},{quantity:null},{unit:null},{dietaryType:null},
   {preparedAt:null},{safeUseBy:null},{storageCondition:null},{packagingCondition:null},{handlingDeclaredAt:null},
   {pickupLocation:null},{pickupCity:null},{pickupAddress:null},{pickupStartAt:null},{pickupEndAt:null},
   {pickupContactPerson:null},{pickupContactPhone:null},{allergenDisclosure:'UNKNOWN' as const},
   {preparedAt:future(-3),pickupStartAt:future(-2),pickupEndAt:future(-1)},
  ]){
   const d=await create(donor,change as Prisma.DonationUncheckedCreateInput);
   const eligibility=await get(donor,d.id);
   expect(eligibility.status).toBe(200);
   expect(eligibility.body.data.readyToPublish).toBe(false);
   expect(eligibility.body.data.matchingEligible).toBe(false);
   const res=await post(donor,d.id);
   expect(res.status).toBe(409);
   expect((await prisma.donation.findUniqueOrThrow({where:{id:d.id}})).status).toBe('DRAFT');
   expect(await prisma.foodSafetyPassport.count({where:{donationId:d.id}})).toBe(0);
   expect(await prisma.donationEvent.count({where:{donationId:d.id,type:'PUBLISHED'}})).toBe(0);
   expect(await publicationRepository.isMatchingEligible(d.id,new Date())).toBe(false);
  }
 });
 it('rejects expired deadlines and pickup windows without making donation discoverable',async()=>{
  for(const change of [
   {preparedAt:future(-6),safeUseBy:future(-2),pickupStartAt:future(-4),pickupEndAt:future(-3)},
   {preparedAt:future(-10),safeUseBy:future(-2),pickupStartAt:future(-8),pickupEndAt:future(-4)},
  ]){
   // These rows obey SQL ordering constraints but are now expired.
   // Impossible ordering is separately rejected at the domain and database layers.
   const d=await create(donor,change);
   expect((await post(donor,d.id)).status).toBe(409);
   expect(await publicationRepository.isMatchingEligible(d.id,new Date())).toBe(false);
  }
 });
 it('cannot publish another donor draft, publish unauthenticated or as NGO',async()=>{
  const d=await create();
  expect((await request(app).post(`/api/donations/${d.id}/publish`).send({})).status).toBe(401);
  expect((await post(ngo,d.id)).status).toBe(403);
  expect((await post(other,d.id)).status).toBe(404);
  expect((await get(other,d.id)).status).toBe(404);
  expect((await prisma.donation.findUniqueOrThrow({where:{id:d.id}})).status).toBe('DRAFT');
 });
 it('rejects client-supplied status manipulation without publishing',async()=>{
  const d=await create();
  const response=await request(app).post(`/api/donations/${d.id}/publish`).set('Authorization',bearer.get(donor)!).send({status:'AVAILABLE'});
  expect(response.status).toBe(400);
  expect((await prisma.donation.findUniqueOrThrow({where:{id:d.id}})).status).toBe('DRAFT');
  expect(await prisma.donationEvent.count({where:{donationId:d.id,type:'PUBLISHED'}})).toBe(0);
 });
 it('requires existing APPROVED verification for the actual donation owner',async()=>{
  const d=await create(other);
  const check=await get(other,d.id);
  expect(check.status).toBe(200);
  expect(check.body.data).toMatchObject({donorEligible:false,readyToPublish:false,matchingEligible:false});
  expect(check.body.data.issues).toContain('Approved donor verification is required');
  expect((await post(other,d.id)).status).toBe(409);
  expect(await publicationRepository.isMatchingEligible(d.id,new Date())).toBe(false);
 });
 it('prohibits publishing and editing allocated, completed, cancelled, rejected or expired records',async()=>{
  for(const status of ['ALLOCATED','COMPLETED','CANCELLED','REJECTED','EXPIRED','PENDING_REVIEW'] as const){
   const d=await create(donor,{status} as Prisma.DonationUncheckedCreateInput);
   expect((await post(donor,d.id)).status).toBe(409);
   expect(await publicationRepository.isMatchingEligible(d.id,new Date())).toBe(false);
   expect((await request(app).patch(`/api/donations/${d.id}/food-details`).set('Authorization',bearer.get(donor)!).send({
    foodName:'Attempted edit',foodCategory:'COOKED_MEALS',description:null,
    quantity:15,unit:'PORTIONS',dietaryType:'VEGETARIAN',dietaryDetails:null,
    allergens:[],allergenDisclosure:'NONE_KNOWN',
   })).status).toBe(404);
   expect((await prisma.donation.findUniqueOrThrow({where:{id:d.id}})).status).toBe(status);
  }
 });
 it('concurrent publishing attempts create only one PUBLISHED event',async()=>{
  const d=await create();
  const res=await Promise.all([post(donor,d.id),post(donor,d.id)]);
  expect(res.map(x=>x.status).sort()).toEqual([200,409]);
  expect(await prisma.donationEvent.count({where:{donationId:d.id,type:'PUBLISHED'}})).toBe(1);
 });
});

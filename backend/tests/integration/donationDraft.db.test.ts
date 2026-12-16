import {beforeAll,afterAll,describe,it,expect} from 'vitest';
import request from 'supertest';
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {prisma} from '../../src/infrastructure/database/prisma/client.js';
import {createApp} from '../../src/app.js';
import {PrismaUserRepository} from '../../src/infrastructure/database/repositories/PrismaUserRepository.js';
import {PrismaAuthRepository} from '../../src/infrastructure/database/repositories/PrismaAuthRepository.js';
import {PrismaDonationDraftRepository} from '../../src/infrastructure/database/repositories/PrismaDonationDraftRepository.js';
import {JwtTokenIssuer} from '../../src/infrastructure/auth/JwtTokenIssuer.js';
import {RegisterUser} from '../../src/application/use-cases/RegisterUser.js';
import {ManageDonationDraft} from '../../src/application/use-cases/ManageDonationDraft.js';
import {GetDonorDashboard} from '../../src/application/use-cases/GetDonorDashboard.js';
import {PrismaDonorDashboardRepository} from '../../src/infrastructure/database/repositories/PrismaDonorDashboardRepository.js';
import {LocalDonationImageStorage} from '../../src/infrastructure/files/LocalDonationImageStorage.js';

const food={foodName:'Fresh rice and vegetables',foodCategory:'COOKED_MEALS',description:'Freshly prepared food',quantity:12.5,unit:'PORTIONS',dietaryType:'VEGETARIAN',dietaryDetails:'No meat',allergens:['Wheat','Soy']};
const png=Buffer.from([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82]);
describe.skipIf(!process.env.DATABASE_URL)('Food details drafts — actual PostgreSQL and HTTP',()=>{
 const donorA=randomUUID(),donorB=randomUUID(),ngo=randomUUID();
 const users=[donorA,donorB,ngo],sessions=new PrismaAuthRepository();
 const tokens=new JwtTokenIssuer('testing-donation-ownership-with-signature-32-bytes','1h');
 const auth=new Map<string,string>();
 let folder='',id='';
 let app:ReturnType<typeof createApp>;
 beforeAll(async()=>{
  folder=await mkdtemp(join(tmpdir(),'bakhsh-food-draft-'));
  app=createApp({FRONTEND_URL:'http://localhost:5173'},{
   registerUser:new RegisterUser(new PrismaUserRepository()),sessions,tokens,
   donationDrafts:new ManageDonationDraft(new PrismaDonationDraftRepository(),new LocalDonationImageStorage(folder)),
   donorDashboard:new GetDonorDashboard(new PrismaDonorDashboardRepository()),
  });
  for(const [userId,role] of [[donorA,'DONOR'],[donorB,'DONOR'],[ngo,'NGO']] as const){
   await prisma.user.create({data:{id:userId,email:`food-${userId}@bakhsh.invalid`,fullName:'Food Tester',phone:'+923001234567',passwordHash:'hash-is-unused',role:{connect:{name:role}}}});
   const sid=randomUUID();await sessions.createSession(userId,sid,new Date(Date.now()+3600000));
   auth.set(userId,`Bearer ${tokens.issue(userId,role,sid).accessToken}`);
  }
 });
 afterAll(async()=>{
  await prisma.donationEvent.deleteMany({where:{donation:{donorId:{in:users}}}});
  await prisma.donation.deleteMany({where:{donorId:{in:users}}});
  await prisma.authSession.deleteMany({where:{userId:{in:users}}});
  await prisma.user.deleteMany({where:{id:{in:users}}});
  if(folder)await rm(folder,{recursive:true,force:true});
 });
 const post=(userId:string,body:unknown)=>request(app).post('/api/donations/drafts').set('Authorization',auth.get(userId)!).send(body);
 it('rejects missing name, bad category, zero/negative quantity and missing unit',async()=>{
  for(const bad of [{foodName:''},{foodCategory:'UNKNOWN'},{quantity:0},{quantity:-5},{unit:null}]){
   const res=await post(donorA,{...food,...bad});
   expect(res.status).toBe(400);
  }
  expect(await prisma.donation.count({where:{donorId:donorA}})).toBe(0);
 });
 it('creates a private draft with decimal quantity, allergen data, and CREATED event',async()=>{
  const res=await post(donorA,food);expect(res.status).toBe(201);
  id=res.body.data.id;
  expect(res.body.data).toMatchObject({status:'DRAFT',foodCategory:'COOKED_MEALS',quantity:12.5,unit:'PORTIONS',dietaryType:'VEGETARIAN',allergens:['Wheat','Soy']});
  const saved=await prisma.donation.findUniqueOrThrow({where:{id}});
  expect(saved.status).toBe('DRAFT');expect(saved.quantity?.toString()).toBe('12.5');expect(saved.donorId).toBe(donorA);
  const events=await prisma.donationEvent.findMany({where:{donationId:id}});
  expect(events).toHaveLength(1);expect(events[0]?.type).toBe('CREATED');
  const dashboard=await request(app).get('/api/donors/dashboard').set('Authorization',auth.get(donorA)!);
  expect(dashboard.body.data.stats.total).toBe(1);
 });
 it('only the owner can reopen and edit; NGOs and guests are denied',async()=>{
  expect((await request(app).get('/api/donations/'+id)).status).toBe(401);
  expect((await request(app).get('/api/donations/'+id).set('Authorization',auth.get(ngo)!)).status).toBe(403);
  expect((await request(app).get('/api/donations/'+id).set('Authorization',auth.get(donorB)!)).status).toBe(404);
  expect((await request(app).patch('/api/donations/'+id+'/food-details').set('Authorization',auth.get(donorB)!).send({...food,quantity:99})).status).toBe(404);
  const changed=await request(app).patch('/api/donations/'+id+'/food-details').set('Authorization',auth.get(donorA)!).send({...food,foodName:'Updated rice',quantity:7.25,unit:'KILOGRAMS',allergens:['Peanuts']});
  expect(changed.status).toBe(200);expect(changed.body.data).toMatchObject({foodName:'Updated rice',quantity:7.25,unit:'KILOGRAMS',allergens:['Peanuts'],status:'DRAFT'});
  const reopened=await request(app).get('/api/donations/'+id).set('Authorization',auth.get(donorA)!);
  expect(reopened.status).toBe(200);expect(reopened.body.data.foodName).toBe('Updated rice');
  expect((await prisma.donationEvent.count({where:{donationId:id}}))).toBe(2);
 });
 it('rejects fake images, oversized images, and cross-owner upload',async()=>{
  const url='/api/donations/'+id+'/image';
  expect((await request(app).post(url).set('Authorization',auth.get(donorA)!).attach('image',Buffer.from('fake file'),{filename:'fake.png',contentType:'image/png'})).status).toBe(400);
  expect((await request(app).post(url).set('Authorization',auth.get(donorA)!).attach('image',Buffer.alloc(5*1024*1024+1,1),{filename:'large.png',contentType:'image/png'})).status).toBe(413);
  expect((await request(app).post(url).set('Authorization',auth.get(donorB)!).attach('image',png,{filename:'other.png',contentType:'image/png'})).status).toBe(404);
  expect((await request(app).get(url).set('Authorization',auth.get(donorA)!)).status).toBe(404);
 });
 it('stores images privately, supports authorized retrieval and replacement',async()=>{
  const url='/api/donations/'+id+'/image';
  const first=await request(app).post(url).set('Authorization',auth.get(donorA)!).attach('image',png,{filename:'rice.png',contentType:'image/png'});
  expect(first.status).toBe(200);expect(first.body.data.image.filename).toBe('rice.png');
  expect(first.body.data.image.storageName).toBeUndefined();
  const second=await request(app).post(url).set('Authorization',auth.get(donorA)!).attach('image',png,{filename:'meal.png',contentType:'image/png'});
  expect(second.status).toBe(200);expect(second.body.data.image.filename).toBe('meal.png');
  expect((await request(app).get(url)).status).toBe(401);
  expect((await request(app).get(url).set('Authorization',auth.get(donorB)!)).status).toBe(404);
  const get=await request(app).get(url).set('Authorization',auth.get(donorA)!);
  expect(get.status).toBe(200);expect(get.headers['content-type']).toMatch(/image\/png/);
  expect(get.headers['cache-control']).toMatch(/no-store/);
 });
});

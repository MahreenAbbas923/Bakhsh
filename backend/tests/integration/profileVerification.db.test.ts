import {beforeAll,afterAll,describe,it,expect} from 'vitest';
import {randomUUID} from 'node:crypto';
import {prisma} from '../../src/infrastructure/database/prisma/client.js';
import {PrismaProfileRepository} from '../../src/infrastructure/database/repositories/PrismaProfileRepository.js';
import {PrismaVerificationRepository} from '../../src/infrastructure/database/repositories/PrismaVerificationRepository.js';
import {PrismaAuthorizationRepository} from '../../src/infrastructure/database/repositories/PrismaAuthorizationRepository.js';
const donorId=randomUUID(),ngoId=randomUUID(),adminId=randomUUID(),volunteerId=randomUUID(),orgId=randomUUID();
const verificationIds:string[]=[];
describe.skipIf(!process.env.DATABASE_URL)('PostgreSQL profile and verification integration',()=>{
 beforeAll(async()=>{
  for(const [id,role] of [[donorId,'DONOR'],[ngoId,'NGO'],[adminId,'ADMIN'],[volunteerId,'VOLUNTEER']] as const){
   await prisma.user.create({data:{id,email:`test-${id}@bakhsh.invalid`,fullName:'Database Test',phone:'+923001234567',passwordHash:'not-a-real-password',role:{connect:{name:role}}}});
  }
  await prisma.volunteerProfile.create({data:{userId:volunteerId}});
  await prisma.organization.create({data:{id:orgId,name:'Test Receiving NGO',type:'NGO',contactPerson:'Test Contact',contactPhone:'+923001234567',city:'Islamabad',ownerId:ngoId}});
 });
 afterAll(async()=>{
  if(verificationIds.length){
   await prisma.verificationAudit.deleteMany({where:{verificationId:{in:verificationIds}}});
   await prisma.verificationDocument.deleteMany({where:{verificationId:{in:verificationIds}}});
   await prisma.verificationSubmissionEvent.deleteMany({where:{verificationId:{in:verificationIds}}});
   await prisma.verification.deleteMany({where:{id:{in:verificationIds}}});
  }
  await prisma.volunteerProfile.deleteMany({where:{userId:volunteerId}});
  await prisma.organization.deleteMany({where:{id:orgId}});
  await prisma.user.deleteMany({where:{id:{in:[donorId,ngoId,adminId,volunteerId]}}});
  await prisma.$disconnect();
 });
 it('updates registered user fields without modifying role or credentials',async()=>{
  const repo=new PrismaProfileRepository(),before=await repo.get(donorId);
  expect(before?.user.role).toBe('DONOR');
  const updated=await repo.update(donorId,'DONOR',{fullName:'New Profile Name',address:'123 Test Street',city:'Islamabad'});
  expect(updated?.user.city).toBe('Islamabad');expect(updated?.user.fullName).toBe('New Profile Name');
  const raw=await prisma.user.findUniqueOrThrow({where:{id:donorId},include:{role:true}});
  expect(raw.role.name).toBe('DONOR');expect(raw.passwordHash).toBe('not-a-real-password');
 });
 it('keeps NGO ownership and organization details connected',async()=>{
  const repo=new PrismaProfileRepository();
  const updated=await repo.update(ngoId,'NGO',{organization:{name:'Updated NGO',contactPerson:'New Contact'}});
  expect(updated?.organization?.name).toBe('Updated NGO');
  const unchanged=await prisma.organization.findUniqueOrThrow({where:{id:orgId}});
  expect(unchanged.ownerId).toBe(ngoId);expect(unchanged.type).toBe('NGO');
  expect(await repo.update(donorId,'DONOR',{organization:{name:'Unauthorized'}})).toBeNull();
 });
 it('allows updating volunteer details without changing unrelated User fields',async()=>{
  const repository=new PrismaProfileRepository();
  const result=await repository.update(volunteerId,'VOLUNTEER',{volunteer:{availability:true,vehicleType:'Bicycle'}});
  expect(result?.volunteer?.availability).toBe(true);
  expect(result?.volunteer?.vehicleType).toBe('Bicycle');
  const current=await prisma.user.findUniqueOrThrow({where:{id:volunteerId},include:{role:true}});
  expect(current.role.name).toBe('VOLUNTEER');
 });
 it('persists submissions, reviewer decisions and resubmission history',async()=>{
  const v=new PrismaVerificationRepository(),admin=new PrismaAuthorizationRepository();
  const submission=await v.submit(ngoId,'Organization certificate provided.');
  expect(submission?.status).toBe('PENDING');expect(submission?.organizationId).toBe(orgId);
  verificationIds.push(submission!.id);
  expect(await v.submit(ngoId,'Duplicate submission')).toBeNull();
  expect(await admin.decideVerification(submission!.id,ngoId,'PENDING','APPROVED','Attempted self review')).toBe(false);
  expect(await admin.decideVerification(submission!.id,adminId,'PENDING','NEEDS_INFO','Provide current certificate')).toBe(true);
  const revised=await v.submit(ngoId,'Updated registration certificate details.');
  expect(revised?.status).toBe('PENDING');
  expect(revised?.submissions).toHaveLength(2);
  expect(revised?.decisions).toHaveLength(1);
  expect(await admin.decideVerification(submission!.id,adminId,'PENDING','APPROVED','Certificate confirmed')).toBe(true);
  const finished=await v.getDetails(submission!.id);
  expect(finished?.status).toBe('APPROVED');expect(finished?.decisions).toHaveLength(2);
  expect(finished?.decisions[1]?.reviewerId).toBe(adminId);
  expect(await v.submit(ngoId,'Cannot override approval')).toBeNull();
 });
 it('persists document metadata under owned submission and rejects another owner',async()=>{
  const v=new PrismaVerificationRepository(),submitted=await v.submit(donorId,'I can provide identification documents.');
  expect(submitted?.status).toBe('PENDING');verificationIds.push(submitted!.id);
  const file=await v.attachDocument(donorId,submitted!.id,{filename:'id.pdf',storageName:randomUUID()+'.pdf',mimeType:'application/pdf',sizeBytes:20});
  expect(file?.filename).toBe('id.pdf');
  const stored=await v.findDocument(submitted!.id,file!.id);
  expect(stored?.subjectOwnerId).toBe(donorId);
  expect(await v.attachDocument(ngoId,submitted!.id,{filename:'bad.pdf',storageName:randomUUID()+'.pdf',mimeType:'application/pdf',sizeBytes:20})).toBeNull();
 });
});

import {Prisma} from '@prisma/client';
import type {AuthorizationRepository,PrivateUserProfile,OrganizationProfile,VolunteerPrivateProfile,VerificationRecord,Decision} from '../../../domain/repositories/AuthorizationRepository.js';
import {prisma} from '../prisma/client.js';
const publicUser=(user:{id:string;fullName:string;email:string;phone:string;role:{name:'DONOR'|'NGO'|'VOLUNTEER'|'ADMIN'}}):PrivateUserProfile=>({
 id:user.id,fullName:user.fullName,email:user.email,phone:user.phone,role:user.role.name,
});
const publicOrganization=(org:{id:string;ownerId:string;name:string;type:'DONOR'|'NGO';contactPerson:string;contactPhone:string;address:string|null;city:string;registrationNumber:string|null}):OrganizationProfile=>({
 id:org.id,ownerId:org.ownerId,name:org.name,type:org.type,contactPerson:org.contactPerson,contactPhone:org.contactPhone,address:org.address,city:org.city,registrationNumber:org.registrationNumber,
});
const publicVolunteer=(profile:{id:string;userId:string;availability:boolean;vehicleType:string|null}):VolunteerPrivateProfile=>({
 id:profile.id,userId:profile.userId,availability:profile.availability,vehicleType:profile.vehicleType,
});
const publicVerification=(v:{id:string;status:'PENDING'|'APPROVED'|'REJECTED'|'NEEDS_INFO';userId:string|null;organizationId:string|null;organization:{ownerId:string}|null}):VerificationRecord=>({
 id:v.id,status:v.status,userId:v.userId,organizationId:v.organizationId,subjectOwnerId:v.userId??v.organization!.ownerId,
});
export class PrismaAuthorizationRepository implements AuthorizationRepository {
 async getPrivateUser(id:string){
  const u=await prisma.user.findFirst({where:{id,isActive:true},include:{role:true}});
  return u?publicUser(u):null;
 }
 async updatePrivateUser(id:string,input:{fullName?:string;phone?:string}){
  const result=await prisma.user.updateMany({where:{id,isActive:true,role:{name:'DONOR'}},data:input});
  return result.count===1?this.getPrivateUser(id):null;
 }
 async getOrganization(id:string){
  const org=await prisma.organization.findUnique({where:{id}});
  return org?publicOrganization(org):null;
 }
 async updateOrganization(id:string,ownerId:string,input:{name?:string;contactPhone?:string;address?:string;city?:string}){
  const updated=await prisma.organization.updateMany({where:{id,ownerId,type:'NGO',owner:{isActive:true,role:{name:'NGO'}}},data:input});
  return updated.count===1?this.getOrganization(id):null;
 }
 async getVolunteerByUser(userId:string){
  const profile=await prisma.volunteerProfile.findUnique({where:{userId}});
  return profile?publicVolunteer(profile):null;
 }
 async updateVolunteerByUser(userId:string,input:{availability:boolean}){
  const updated=await prisma.volunteerProfile.updateMany({where:{userId,user:{isActive:true,role:{name:'VOLUNTEER'}}},data:input});
  return updated.count===1?this.getVolunteerByUser(userId):null;
 }
 async listVerifications(){
  const records=await prisma.verification.findMany({include:{organization:{select:{ownerId:true}}},orderBy:{createdAt:'desc'},take:100});
  return records.map(publicVerification);
 }
 async getVerification(id:string){
  const record=await prisma.verification.findUnique({where:{id},include:{organization:{select:{ownerId:true}}}});
  return record?publicVerification(record):null;
 }
 async decideVerification(id:string,reviewerId:string,expectedStatus:'PENDING'|'NEEDS_INFO',decision:Decision,notes:string){
  return prisma.$transaction(async tx=>{
   // Enforce administrator status AND non-self-review at write time to prevent TOCTOU.
   const reviewer=await tx.user.findFirst({where:{id:reviewerId,isActive:true,role:{name:'ADMIN'}},select:{id:true}});
   if(!reviewer)return false;
   const record=await tx.verification.findUnique({where:{id},include:{organization:{select:{ownerId:true}}}});
   if(!record||record.status!==expectedStatus)return false;
   if((record.userId??record.organization?.ownerId)===reviewerId)return false;
   const updated=await tx.verification.updateMany({
    where:{id,status:expectedStatus},
    data:{status:decision,reviewerId,reviewedAt:new Date(),notes},
   });
   if(updated.count!==1)return false;
   await tx.verificationAudit.create({data:{verificationId:id,reviewerId,previousStatus:expectedStatus,newStatus:decision,notes}});
   return true;
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
 }
}

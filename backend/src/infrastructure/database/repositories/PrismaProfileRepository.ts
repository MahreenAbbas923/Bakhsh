import {Prisma} from '@prisma/client';
import {prisma} from '../prisma/client.js';
import type {ProfileRepository,CompleteProfile,ProfileChanges} from '../../../domain/repositories/ProfileRepository.js';
import type {RoleName} from '../../../domain/enums/role.js';
const select={role:true,organizations:{orderBy:{createdAt:'asc' as const},take:1},volunteerProfile:true} as const;
export class PrismaProfileRepository implements ProfileRepository {
 async get(userId:string):Promise<CompleteProfile|null>{
  const user=await prisma.user.findFirst({where:{id:userId,isActive:true},include:select});
  if(!user)return null;
  const organization=user.organizations[0]??null,volunteer=user.volunteerProfile;
  return {
   user:{id:user.id,fullName:user.fullName,email:user.email,phone:user.phone,address:user.address,city:user.city,role:user.role.name},
   donorType:user.role.name==='DONOR'?(organization?'ORGANIZATION':'INDIVIDUAL'):null,
   organization:organization?{id:organization.id,name:organization.name,type:organization.type,contactPerson:organization.contactPerson,contactPhone:organization.contactPhone,address:organization.address,city:organization.city,registrationNumber:organization.registrationNumber,capacityKg:organization.capacityKg?.toString()??null}:null,
   volunteer:volunteer?{availability:volunteer.availability,vehicleType:volunteer.vehicleType}:null,
  };
 }
 async update(userId:string,role:RoleName,changes:ProfileChanges):Promise<CompleteProfile|null>{
  try{
   await prisma.$transaction(async tx=>{
    const {organization,volunteer,...userChanges}=changes;
    // Validate the authenticated account even if the request changes only nested profile fields.
    const account=await tx.user.findFirst({where:{id:userId,isActive:true,role:{name:role}},select:{id:true}});
    if(!account)throw new Error('STALE_USER');
    if(Object.keys(userChanges).length>0){
     const user=await tx.user.updateMany({where:{id:userId,isActive:true,role:{name:role}},data:userChanges});
     if(user.count!==1)throw new Error('STALE_USER');
    }
    if(organization){
     const updated=await tx.organization.updateMany({where:{ownerId:userId,type:role==='NGO'?'NGO':'DONOR'},data:organization});
     if(updated.count!==1)throw new Error('STALE_ORGANIZATION');
    }
    if(volunteer){
     const updated=await tx.volunteerProfile.updateMany({where:{userId},data:volunteer});
     if(updated.count!==1)throw new Error('STALE_VOLUNTEER');
    }
   },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
  }catch(error){
   if(error instanceof Error&&error.message.startsWith('STALE_'))return null;
   throw error;
  }
  return this.get(userId);
 }
}

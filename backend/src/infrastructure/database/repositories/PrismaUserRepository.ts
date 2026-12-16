import { Prisma } from '@prisma/client';
import { DomainError } from '../../../domain/errors/DomainError.js';
import type { NewUser,UserRecord,UserRepository } from '../../../domain/repositories/UserRepository.js';
import { prisma } from '../prisma/client.js';
export class PrismaUserRepository implements UserRepository {
 async findByEmail(email:string):Promise<UserRecord|null>{
  const user=await prisma.user.findUnique({where:{email},include:{role:true}});
  return user && user.isActive ? {id:user.id,email:user.email,fullName:user.fullName,phone:user.phone,role:user.role.name,passwordHash:user.passwordHash}:null;
 }
 async createRegistration(data:NewUser):Promise<UserRecord>{
  try {
   return await prisma.$transaction(async tx=>{
    const user=await tx.user.create({
     data:{email:data.email,fullName:data.fullName,phone:data.phone,passwordHash:data.passwordHash,role:{connect:{name:data.role}}},include:{role:true},
    });
    if(data.organization)await tx.organization.create({data:{
     name:data.organization.name,contactPerson:data.organization.contactPerson,
     contactPhone:data.organization.contactPhone,address:data.organization.address,city:data.organization.city,
     registrationNumber:data.organization.registrationNumber,
     type:data.role==='NGO'?'NGO':'DONOR',ownerId:user.id,
    }});
    if(data.role==='VOLUNTEER')await tx.volunteerProfile.create({data:{userId:user.id}});
    return {id:user.id,email:user.email,fullName:user.fullName,phone:user.phone,role:user.role.name,passwordHash:user.passwordHash};
   });
  }catch(error){
   if(error instanceof Prisma.PrismaClientKnownRequestError){
    if(error.code==='P2002')throw new DomainError('Email already registered',409);
    if(error.code==='P2003'||error.code==='P2025')throw new DomainError('Registration could not be completed',400);
   }
   throw error;
  }
 }
}
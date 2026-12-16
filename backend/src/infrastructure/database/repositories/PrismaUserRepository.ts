import type { NewUser, UserRecord, UserRepository } from '../../../domain/repositories/UserRepository.js';
import { prisma } from '../prisma/client.js';
export class PrismaUserRepository implements UserRepository {
  async findByEmail(email:string):Promise<UserRecord|null> {
    const user = await prisma.user.findUnique({where:{email},include:{role:true}});
    return user ? {id:user.id,email:user.email,fullName:user.fullName,role:user.role.name,passwordHash:user.passwordHash} : null;
  }
  async create(data:NewUser):Promise<UserRecord> {
    const user = await prisma.user.create({data:{email:data.email,fullName:data.fullName,passwordHash:data.passwordHash,role:{connect:{name:data.role}}},include:{role:true}});
    return {id:user.id,email:user.email,fullName:user.fullName,role:user.role.name,passwordHash:user.passwordHash};
  }
}
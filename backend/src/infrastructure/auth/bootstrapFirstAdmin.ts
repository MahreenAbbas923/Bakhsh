import bcrypt from 'bcrypt';
import {PrismaClient} from '@prisma/client';
import {z} from 'zod';
import {phoneSchema,passwordSchema} from '../../application/dto/user.js';
export const bootstrapAdminInput=z.strictObject({
 email:z.email().trim().toLowerCase().max(254),
 fullName:z.string().trim().min(2).max(120),
 phone:phoneSchema,
 password:passwordSchema,
});
export type BootstrapAdminInput=z.infer<typeof bootstrapAdminInput>;
export async function bootstrapFirstAdmin(db:PrismaClient,input:BootstrapAdminInput):Promise<string>{
 const valid=bootstrapAdminInput.parse(input);
 const hash=await bcrypt.hash(valid.password,12);
 return db.$transaction(async tx=>{
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(48522026)::text`;
  const count=await tx.user.count({where:{role:{name:'ADMIN'}}});
  if(count!==0)throw new Error('An administrator already exists; bootstrap is disabled');
  if(await tx.user.findUnique({where:{email:valid.email},select:{id:true}}))throw new Error('Email already registered; refusing to elevate an existing account');
  const role=await tx.role.findUnique({where:{name:'ADMIN'},select:{id:true}});
  if(!role)throw new Error('Role catalog missing; run db:seed first');
  const created=await tx.user.create({data:{email:valid.email,fullName:valid.fullName,phone:valid.phone,passwordHash:hash,roleId:role.id}});
  return created.id;
 },{isolationLevel:'Serializable'});
}

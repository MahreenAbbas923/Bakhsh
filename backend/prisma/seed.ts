import 'dotenv/config';
import { PrismaClient, RoleName } from '@prisma/client';
const prisma=new PrismaClient();
async function main(){
  for(const name of Object.values(RoleName)) await prisma.role.upsert({where:{name},update:{},create:{name}});
  console.log('Seeded role catalog without default credentials.');
}
main().catch(error=>{console.error('Seeding failed:',error instanceof Error?error.message:'unknown error');process.exitCode=1;}).finally(()=>prisma.$disconnect());
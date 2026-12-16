import 'dotenv/config';
import {PrismaClient} from '@prisma/client';
import {bootstrapFirstAdmin} from '../src/infrastructure/auth/bootstrapFirstAdmin.js';

async function main(){
 if(process.env.ADMIN_BOOTSTRAP_CONFIRM!=='YES')throw new Error('Explicit ADMIN_BOOTSTRAP_CONFIRM=YES required');
 const email=process.env.ADMIN_BOOTSTRAP_EMAIL;
 const fullName=process.env.ADMIN_BOOTSTRAP_NAME;
 const phone=process.env.ADMIN_BOOTSTRAP_PHONE;
 const password=process.env.ADMIN_BOOTSTRAP_PASSWORD;
 if(!email||!fullName||!phone||!password)throw new Error('Set ADMIN_BOOTSTRAP_EMAIL, NAME, PHONE and PASSWORD in the operator environment');
 const db=new PrismaClient();
 try{
  await bootstrapFirstAdmin(db,{email,fullName,phone,password});
  console.log('First administrator account created. Sign in with the provided credentials.');
 }finally{await db.$disconnect();}
}
main().catch(error=>{
 // Never print environment variables, passwords or database SQL details.
 console.error(error instanceof Error&&(/administrator already exists|Email already registered|Role catalog missing|Explicit |Set ADMIN_/.test(error.message))?error.message:'Admin bootstrap failed; verify the input and database');
 process.exitCode=1;
});

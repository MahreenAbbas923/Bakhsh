import {Prisma} from '@prisma/client';
import type {DonorDashboardRepository,DonorDashboardData,DonorDashboardAction,DonorDashboardActivity} from '../../../domain/repositories/DonorDashboardRepository.js';
import {prisma} from '../prisma/client.js';

const HOUR=60*60*1000;
export class PrismaDonorDashboardRepository implements DonorDashboardRepository{
 async getDashboard(donorId:string,at:Date):Promise<DonorDashboardData>{
  const within24h=new Date(at.getTime()+24*HOUR);
  return prisma.$transaction(async tx=>{
   const scope={donorId};
   const [total,available,allocated,completed,attention,eventRows,verification]=await Promise.all([
    tx.donation.count({where:scope}),
    // An AVAILABLE status alone is not enough: safe-use time must still be in the future.
    tx.donation.count({where:{...scope,status:'AVAILABLE',safeUseBy:{gt:at}}}),
    tx.donation.count({where:{...scope,status:'ALLOCATED'}}),
    tx.donation.count({where:{...scope,status:'COMPLETED'}}),
    tx.donation.findMany({
     where:{...scope,OR:[
      {status:{in:['DRAFT','PENDING_REVIEW']}},
      {status:'AVAILABLE',OR:[{safeUseBy:null},{safeUseBy:{gt:at,lte:within24h}}]},
     ]},
     select:{id:true,title:true,status:true,safeUseBy:true},
     orderBy:[{createdAt:'desc'},{id:'desc'}],take:15,
    }),
    tx.donationEvent.findMany({
     where:{donation:{donorId}},
     select:{id:true,type:true,occurredAt:true,donation:{select:{id:true,title:true}}},
     orderBy:[{occurredAt:'desc'},{id:'desc'}],take:10,
    }),
    tx.verification.findFirst({
     where:{OR:[{userId:donorId},{organization:{ownerId:donorId,type:'DONOR'}}]},
     select:{id:true,status:true},orderBy:{createdAt:'desc'},
    }),
   ]);
   const actions:DonorDashboardAction[]=attention.map(donation=>{
    const kind=donation.status==='DRAFT'?'COMPLETE_DETAILS'
     :donation.status==='PENDING_REVIEW'?'AWAITING_REVIEW'
     :donation.safeUseBy===null?'MISSING_DEADLINE':'SAFE_USE_DEADLINE';
    return {id:`donation:${donation.id}:${kind}`,kind,title:donation.title,donationId:donation.id,dueAt:donation.safeUseBy?.toISOString()??null};
   });
   if(verification?.status==='NEEDS_INFO')actions.unshift({
    id:`verification:${verification.id}`,kind:'VERIFICATION_INFO',title:'Your verification needs more information',donationId:null,dueAt:null,
   });
   const recentActivity:DonorDashboardActivity[]=eventRows.map(event=>({
    id:event.id,donationId:event.donation.id,donationTitle:event.donation.title,
    type:event.type,occurredAt:event.occurredAt.toISOString(),
   }));
   return {stats:{total,available,allocated,completed},actions,recentActivity};
  },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
 }
}

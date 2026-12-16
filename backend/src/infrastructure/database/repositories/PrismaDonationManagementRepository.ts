import {Prisma} from '@prisma/client';
import {prisma} from '../prisma/client.js';
import {DomainError} from '../../../domain/errors/DomainError.js';
import {assertCanCancelDonation,canCancelDonation,canEditDonation,isEffectivelyExpired} from '../../../domain/services/donationLifecycle.js';
import type {DonationManagementRepository,DonationSummary,DonationManagementDetail,PassportView} from '../../../domain/repositories/DonationManagementRepository.js';

type DonationRecord=Prisma.DonationGetPayload<object>;
const summary=(d:DonationRecord,now:Date):DonationSummary=>({
 id:d.id,foodName:d.title,status:d.status,
 effectivelyExpired:isEffectivelyExpired(d.status,d.safeUseBy,now),
 quantity:d.quantity?.toNumber()??null,unit:d.unit,foodCategory:d.foodCategory,
 city:d.pickupCity,safeUseBy:d.safeUseBy?.toISOString()??null,
 createdAt:d.createdAt.toISOString(),updatedAt:d.updatedAt.toISOString(),
 cancelledAt:d.cancelledAt?.toISOString()??null,
});
const eventProjection={id:true,type:true,occurredAt:true,reason:true} as const;
const toEvent=(event:{id:string;type:string;occurredAt:Date;reason:string|null})=>({
 id:event.id,type:event.type,occurredAt:event.occurredAt.toISOString(),reason:event.reason,
});
const unavailableAllocations={available:false,records:[] as never[],message:'Allocation and recipient assignments are not yet implemented.'};
const unavailableDelivery={available:false,records:[] as never[],message:'Rescue missions, volunteer handover and delivery confirmation are not yet implemented.'};
export class PrismaDonationManagementRepository implements DonationManagementRepository{
 async list(donorId:string,filter:{status:'ALL'|'DRAFT'|'PENDING_REVIEW'|'AVAILABLE'|'ALLOCATED'|'COMPLETED'|'CANCELLED'|'REJECTED'|'EXPIRED';search:string;limit:number;offset:number},now:Date){
  const where:Prisma.DonationWhereInput={donorId};
  if(filter.status!=='ALL')where.status=filter.status;
  if(filter.search)where.title={contains:filter.search,mode:'insensitive'};
  return prisma.$transaction(async tx=>{
   const [total,items]=await Promise.all([
    tx.donation.count({where}),
    tx.donation.findMany({where,orderBy:[{createdAt:'desc'},{id:'desc'}],skip:filter.offset,take:filter.limit}),
   ]);
   return {total,items:items.map(d=>summary(d,now))};
  },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
 }
 private async detailFrom(tx:Prisma.TransactionClient,d:DonationRecord,now:Date):Promise<DonationManagementDetail>{
  const [events,passport]=await Promise.all([
   tx.donationEvent.findMany({where:{donationId:d.id},select:eventProjection,orderBy:[{occurredAt:'desc'},{id:'desc'}]}),
   tx.foodSafetyPassport.findUnique({where:{donationId:d.id},select:{id:true}}),
  ]);
  return {
   donation:{
    ...summary(d,now),description:d.description,dietaryType:d.dietaryType,dietaryDetails:d.dietaryDetails,
    allergens:d.allergens,allergenDisclosure:d.allergenDisclosure,
    storageCondition:d.storageCondition,storageDetails:d.storageDetails,
    packagingCondition:d.packagingCondition,packagingDetails:d.packagingDetails,
    preparedAt:d.preparedAt?.toISOString()??null,handlingDeclaredAt:d.handlingDeclaredAt?.toISOString()??null,
    pickupLocation:d.pickupLocation,pickupAddress:d.pickupAddress,
    pickupStartAt:d.pickupStartAt?.toISOString()??null,pickupEndAt:d.pickupEndAt?.toISOString()??null,
    contactPerson:d.pickupContactPerson,contactPhone:d.pickupContactPhone,instructions:d.pickupInstructions,
    cancellationReason:d.cancellationReason,
   },
   events:events.map(toEvent),allocations:unavailableAllocations,delivery:unavailableDelivery,
   passportAvailable:!!passport,canEdit:canEditDonation(d.status),canCancel:canCancelDonation(d.status),
  };
 }
 async detail(donorId:string,id:string,now:Date){
  return prisma.$transaction(async tx=>{
   const donation=await tx.donation.findFirst({where:{id,donorId}});
   return donation?this.detailFrom(tx,donation,now):null;
  },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
 }
 async cancel(donorId:string,id:string,reason:string,now:Date){
  return prisma.$transaction(async tx=>{
   // Serialize with publishing and existing draft writers. No allocation/missions exist yet,
   // so only DRAFT and AVAILABLE may be cancelled. Future allocation modules MUST lock
   // this same record before creating commitments.
   const locked=await tx.$queryRaw<{id:string}[]>`SELECT id FROM donations WHERE id=${id}::uuid AND donor_id=${donorId}::uuid FOR UPDATE`;
   if(!locked.length)return null;
   const d=await tx.donation.findFirst({where:{id,donorId}});
   if(!d)return null;
   assertCanCancelDonation(d.status);
   const updated=await tx.donation.update({where:{id},data:{status:'CANCELLED',cancelledAt:now,cancellationReason:reason}});
   await tx.donationEvent.create({data:{donationId:id,actorId:donorId,type:'CANCELLED',reason,occurredAt:now}});
   return this.detailFrom(tx,updated,now);
  });
 }
 async passport(donorId:string,id:string):Promise<PassportView|null>{
  return prisma.$transaction(async tx=>{
   const owned=await tx.donation.findFirst({where:{id,donorId},select:{id:true}});
   if(!owned)return null;
   const passport=await tx.foodSafetyPassport.findUnique({where:{donationId:id}});
   if(!passport)return null;
   const events=await tx.donationEvent.findMany({
    where:{donationId:id,type:{in:['PUBLISHED','CANCELLED']}},
    select:eventProjection,orderBy:[{occurredAt:'asc'},{id:'asc'}],
   });
   return {
    id:passport.id,donationId:id,donorName:passport.donorName,submittedAt:passport.submittedAt.toISOString(),
    snapshot:passport.snapshot,
    traceability:{
     events:events.map(toEvent),pickupConfirmation:null,deliveryConfirmation:null,recipientConfirmation:null,
    },
    notice:'Donor-declared traceability record only; not independent certification. No pickup, delivery or recipient confirmation has occurred in the current platform.',
   };
  },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
 }
}

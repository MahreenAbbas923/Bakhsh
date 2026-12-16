import {Prisma} from '@prisma/client';
import {prisma} from '../prisma/client.js';
import {DomainError} from '../../../domain/errors/DomainError.js';
import {parseDonorDateTime,formatDonorDateTime,assertPickupTimes} from '../../../domain/services/donationSchedule.js';
import type {DonationDraftRepository,FoodDetails,DonationDraft,StoredDonationImage,FoodSafetyInput,PickupDetails} from '../../../domain/repositories/DonationDraftRepository.js';
type RecordShape=Prisma.DonationGetPayload<object>;
function toDraft(d:RecordShape):DonationDraft{
 return {
  id:d.id,status:'DRAFT',foodName:d.title,foodCategory:d.foodCategory!,
  description:d.description,quantity:d.quantity?.toNumber()??0,
  unit:d.unit!,dietaryType:d.dietaryType!,dietaryDetails:d.dietaryDetails,
  allergens:d.allergens,allergenDisclosure:d.allergenDisclosure,createdAt:d.createdAt.toISOString(),updatedAt:d.updatedAt.toISOString(),
  image:d.imageStorageName?{id:d.id,filename:d.imageName!,mimeType:d.imageMimeType!,sizeBytes:d.imageSizeBytes!}:null,
  foodSafety:d.preparedAt&&d.safeUseBy&&d.storageCondition&&d.packagingCondition&&d.handlingDeclaredAt?{
   preparedAt:formatDonorDateTime(d.preparedAt,d.preparedOffsetMinutes),
   safeUseBy:formatDonorDateTime(d.safeUseBy,d.safeUseOffsetMinutes),
   storageCondition:d.storageCondition,storageDetails:d.storageDetails,
   packagingCondition:d.packagingCondition,packagingDetails:d.packagingDetails,
   handlingDeclaredAt:d.handlingDeclaredAt.toISOString(),
  }:null,
  pickup:d.pickupLocation&&d.pickupCity&&d.pickupAddress&&d.pickupStartAt&&d.pickupEndAt&&d.pickupContactPerson&&d.pickupContactPhone?{
   pickupLocation:d.pickupLocation,city:d.pickupCity,address:d.pickupAddress,
   pickupStartAt:formatDonorDateTime(d.pickupStartAt,d.pickupStartOffsetMinutes),
   pickupEndAt:formatDonorDateTime(d.pickupEndAt,d.pickupEndOffsetMinutes),
   contactPerson:d.pickupContactPerson,contactPhone:d.pickupContactPhone,
   instructions:d.pickupInstructions,
  }:null,
 };
}
const fields=(details:FoodDetails)=>({
 title:details.foodName,foodCategory:details.foodCategory,description:details.description,
 quantity:new Prisma.Decimal(details.quantity),unit:details.unit,dietaryType:details.dietaryType,
 dietaryDetails:details.dietaryDetails,allergens:details.allergens,allergenDisclosure:details.allergenDisclosure,
});
export class PrismaDonationDraftRepository implements DonationDraftRepository {
 async create(donorId:string,details:FoodDetails){
  const d=await prisma.$transaction(async tx=>{
   const created=await tx.donation.create({data:{...fields(details),donorId,status:'DRAFT'}});
   await tx.donationEvent.create({data:{donationId:created.id,actorId:donorId,type:'CREATED'}});
   return created;
  });
  return toDraft(d);
 }
 async getOwned(donorId:string,id:string){
  const d=await prisma.donation.findFirst({where:{id,donorId,status:'DRAFT'}});
  return d?toDraft(d):null;
 }
 async updateOwned(donorId:string,id:string,details:FoodDetails){
  const d=await prisma.$transaction(async tx=>{
   const updated=await tx.donation.updateMany({where:{id,donorId,status:'DRAFT'},data:fields(details)});
   if(updated.count!==1)return null;
   await tx.donationEvent.create({data:{donationId:id,actorId:donorId,type:'UPDATED'}});
   return tx.donation.findFirst({where:{id,donorId,status:'DRAFT'}});
  });
  return d?toDraft(d):null;
 }
 async setImage(donorId:string,id:string,image:{storageName:string;filename:string;mimeType:string;sizeBytes:number}){
  const d=await prisma.$transaction(async tx=>{
   // Lock the existing row so two simultaneous uploads cannot orphan one another.
   const rows=await tx.$queryRaw<{image_storage_name:string|null}[]>`SELECT image_storage_name FROM donations WHERE id=${id}::uuid AND donor_id=${donorId}::uuid AND status='DRAFT'::"DonationStatus" FOR UPDATE`;
   if(rows.length!==1)return null;
   const previous=rows[0]!.image_storage_name;
   const updated=await tx.donation.update({where:{id},data:{imageStorageName:image.storageName,imageName:image.filename,imageMimeType:image.mimeType,imageSizeBytes:image.sizeBytes}});
   await tx.donationEvent.create({data:{donationId:id,actorId:donorId,type:'UPDATED'}});
   return {draft:toDraft(updated),oldStorageName:previous};
  });
  return d;
 }
 async updateSafety(donorId:string,id:string,safety:FoodSafetyInput):Promise<DonationDraft|null>{
  return prisma.$transaction(async tx=>{
   const locks=await tx.$queryRaw<{id:string}[]>`SELECT id FROM donations WHERE id=${id}::uuid AND donor_id=${donorId}::uuid AND status='DRAFT'::"DonationStatus" FOR UPDATE`;
   if(!locks.length)return null;
   const previous=await tx.donation.findUniqueOrThrow({where:{id}});
   const prepared=parseDonorDateTime(safety.preparedAt),deadline=parseDonorDateTime(safety.safeUseBy);
   if(previous.pickupStartAt&&previous.pickupEndAt&&previous.pickupLocation&&previous.pickupCity&&previous.pickupAddress&&previous.pickupContactPerson&&previous.pickupContactPhone){
    const priorPickup:PickupDetails={
     pickupLocation:previous.pickupLocation,city:previous.pickupCity,address:previous.pickupAddress,
     pickupStartAt:formatDonorDateTime(previous.pickupStartAt,previous.pickupStartOffsetMinutes),
     pickupEndAt:formatDonorDateTime(previous.pickupEndAt,previous.pickupEndOffsetMinutes),
     contactPerson:previous.pickupContactPerson,contactPhone:previous.pickupContactPhone,
     instructions:previous.pickupInstructions,
    };
    assertPickupTimes(priorPickup,{...safety,handlingDeclaredAt:new Date().toISOString()},new Date());
   }
   const updated=await tx.donation.update({where:{id},data:{
    preparedAt:prepared.instant,preparedOffsetMinutes:prepared.offsetMinutes,
    safeUseBy:deadline.instant,safeUseOffsetMinutes:deadline.offsetMinutes,
    storageCondition:safety.storageCondition,storageDetails:safety.storageDetails,
    packagingCondition:safety.packagingCondition,packagingDetails:safety.packagingDetails,
    handlingDeclaredAt:new Date(),
   }});
   await tx.donationEvent.create({data:{donationId:id,actorId:donorId,type:'UPDATED'}});
   return toDraft(updated);
  });
 }
 async updatePickup(donorId:string,id:string,pickup:PickupDetails):Promise<DonationDraft|null>{
  return prisma.$transaction(async tx=>{
   const locks=await tx.$queryRaw<{id:string}[]>`SELECT id FROM donations WHERE id=${id}::uuid AND donor_id=${donorId}::uuid AND status='DRAFT'::"DonationStatus" FOR UPDATE`;
   if(!locks.length)return null;
   const previous=await tx.donation.findUniqueOrThrow({where:{id}});
   if(!previous.preparedAt||!previous.safeUseBy||!previous.storageCondition||!previous.packagingCondition||!previous.handlingDeclaredAt)
    throw new DomainError('Complete Food Safety before pickup details',409);
   assertPickupTimes(pickup,{
    preparedAt:formatDonorDateTime(previous.preparedAt,previous.preparedOffsetMinutes),
    safeUseBy:formatDonorDateTime(previous.safeUseBy,previous.safeUseOffsetMinutes),
    storageCondition:previous.storageCondition,storageDetails:previous.storageDetails,
    packagingCondition:previous.packagingCondition,packagingDetails:previous.packagingDetails,
    handlingDeclaredAt:previous.handlingDeclaredAt.toISOString(),
   },new Date());
   const start=parseDonorDateTime(pickup.pickupStartAt),end=parseDonorDateTime(pickup.pickupEndAt);
   const updated=await tx.donation.update({where:{id},data:{
    pickupLocation:pickup.pickupLocation,pickupCity:pickup.city,pickupAddress:pickup.address,
    pickupStartAt:start.instant,pickupStartOffsetMinutes:start.offsetMinutes,
    pickupEndAt:end.instant,pickupEndOffsetMinutes:end.offsetMinutes,
    pickupContactPerson:pickup.contactPerson,pickupContactPhone:pickup.contactPhone,
    pickupInstructions:pickup.instructions,
   }});
   await tx.donationEvent.create({data:{donationId:id,actorId:donorId,type:'UPDATED'}});
   return toDraft(updated);
  });
 }
 async getOwnedImage(donorId:string,id:string):Promise<StoredDonationImage|null>{
  const d=await prisma.donation.findFirst({where:{id,donorId,status:'DRAFT',imageStorageName:{not:null}},select:{imageStorageName:true,imageName:true,imageMimeType:true,imageSizeBytes:true}});
  return d?.imageStorageName?{storageName:d.imageStorageName,filename:d.imageName!,mimeType:d.imageMimeType!,sizeBytes:d.imageSizeBytes!}:null;
 }
}

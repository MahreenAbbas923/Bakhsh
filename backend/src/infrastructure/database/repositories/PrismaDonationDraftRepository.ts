import {Prisma} from '@prisma/client';
import {prisma} from '../prisma/client.js';
import type {DonationDraftRepository,FoodDetails,DonationDraft,StoredDonationImage} from '../../../domain/repositories/DonationDraftRepository.js';
type RecordShape=Prisma.DonationGetPayload<object>;
function toDraft(d:RecordShape):DonationDraft{
 return {
  id:d.id,status:'DRAFT',foodName:d.title,foodCategory:d.foodCategory!,
  description:d.description,quantity:d.quantity?.toNumber()??0,
  unit:d.unit!,dietaryType:d.dietaryType!,dietaryDetails:d.dietaryDetails,
  allergens:d.allergens,createdAt:d.createdAt.toISOString(),updatedAt:d.updatedAt.toISOString(),
  image:d.imageStorageName?{id:d.id,filename:d.imageName!,mimeType:d.imageMimeType!,sizeBytes:d.imageSizeBytes!}:null,
 };
}
const fields=(details:FoodDetails)=>({
 title:details.foodName,foodCategory:details.foodCategory,description:details.description,
 quantity:new Prisma.Decimal(details.quantity),unit:details.unit,dietaryType:details.dietaryType,
 dietaryDetails:details.dietaryDetails,allergens:details.allergens,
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
 async getOwnedImage(donorId:string,id:string):Promise<StoredDonationImage|null>{
  const d=await prisma.donation.findFirst({where:{id,donorId,status:'DRAFT',imageStorageName:{not:null}},select:{imageStorageName:true,imageName:true,imageMimeType:true,imageSizeBytes:true}});
  return d?.imageStorageName?{storageName:d.imageStorageName,filename:d.imageName!,mimeType:d.imageMimeType!,sizeBytes:d.imageSizeBytes!}:null;
 }
}

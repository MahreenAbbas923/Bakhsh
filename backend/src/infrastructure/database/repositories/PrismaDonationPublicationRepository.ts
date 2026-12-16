import {Prisma} from '@prisma/client';
import {prisma} from '../prisma/client.js';
import {DomainError} from '../../../domain/errors/DomainError.js';
import {assessPublication,type PublicationSnapshot} from '../../../domain/services/donationPublication.js';
import type {DonationPublicationRepository} from '../../../domain/repositories/DonationPublicationRepository.js';

// The same organization subject is used by the existing verification workflow.
const ownerInclude={donor:{include:{role:true,organizations:{
 where:{type:'DONOR' as const},orderBy:{createdAt:'asc' as const},take:1,
}}}} as const;
type OwnedDonation=Prisma.DonationGetPayload<{include:typeof ownerInclude}>;
export class PrismaDonationPublicationRepository implements DonationPublicationRepository {
 private async snapshot(tx:Prisma.TransactionClient,d:OwnedDonation):Promise<PublicationSnapshot>{
  const organization=d.donor.organizations[0];
  const verification=await tx.verification.findFirst({
   where:organization?{organizationId:organization.id}:{userId:d.donorId},
   orderBy:{createdAt:'desc'},select:{status:true},
  });
  return {
   id:d.id,donorId:d.donorId,status:d.status,
   donorActive:d.donor.isActive,donorRole:d.donor.role.name,
   verificationStatus:verification?.status??null,
   title:d.title,foodCategory:d.foodCategory,description:d.description,
   quantity:d.quantity?.toNumber()??null,unit:d.unit,dietaryType:d.dietaryType,
   allergens:d.allergens,allergenDisclosure:d.allergenDisclosure,
   preparedAt:d.preparedAt,safeUseBy:d.safeUseBy,
   storageCondition:d.storageCondition,storageDetails:d.storageDetails,
   packagingCondition:d.packagingCondition,packagingDetails:d.packagingDetails,
   handlingDeclaredAt:d.handlingDeclaredAt,
   pickupLocation:d.pickupLocation,pickupCity:d.pickupCity,
   pickupAddress:d.pickupAddress,pickupStartAt:d.pickupStartAt,pickupEndAt:d.pickupEndAt,
   pickupContactPerson:d.pickupContactPerson,pickupContactPhone:d.pickupContactPhone,
   pickupInstructions:d.pickupInstructions,
  };
 }
 async getOwnedSnapshot(donorId:string,id:string){
  return prisma.$transaction(async tx=>{
   const d=await tx.donation.findFirst({where:{id,donorId},include:ownerInclude});
   return d?this.snapshot(tx,d):null;
  },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
 }
 async publishOwned(donorId:string,id:string,now:Date){
  return prisma.$transaction(async tx=>{
   // Lock the same database record used by all food/pickup draft writes.
   // This serializes repeated publish calls with concurrent owners' edits.
   const rows=await tx.$queryRaw<{id:string}[]>`SELECT id FROM donations WHERE id=${id}::uuid AND donor_id=${donorId}::uuid FOR UPDATE`;
   if(rows.length!==1)return null;
   const d=await tx.donation.findFirst({where:{id,donorId},include:ownerInclude});
   if(!d)return null;
   if(d.status!=='DRAFT')throw new DomainError('Only a DRAFT donation may be published',409);
   const check=assessPublication(await this.snapshot(tx,d),now);
   if(!check.readyToPublish)throw new DomainError(check.issues.join('; ')||'Donation is incomplete',409);
   const updated=await tx.donation.updateMany({where:{id,donorId,status:'DRAFT'},data:{status:'AVAILABLE'}});
   if(updated.count!==1)throw new DomainError('Donation changed during publication',409);
   // Capture the declarations once, inside the SAME transaction as status and event.
   // Never reconstruct a publication-time passport from mutable current fields.
   await tx.foodSafetyPassport.create({data:{
    donationId:id,donorId,donorName:d.donor.fullName,submittedAt:now,
    snapshot:{
     schemaVersion:1,source:'DONOR_DECLARATION',independentCertification:false,
     food:{
      name:d.title,category:d.foodCategory,description:d.description,
      quantity:d.quantity?.toString()??null,unit:d.unit,
      dietaryType:d.dietaryType,dietaryDetails:d.dietaryDetails,
      allergens:d.allergens,allergenDisclosure:d.allergenDisclosure,
     },
     safety:{
      preparedAt:d.preparedAt?.toISOString()??null,safeUseBy:d.safeUseBy?.toISOString()??null,
      storageCondition:d.storageCondition,storageDetails:d.storageDetails,
      packagingCondition:d.packagingCondition,packagingDetails:d.packagingDetails,
      handlingDeclaredAt:d.handlingDeclaredAt?.toISOString()??null,
     },
     pickup:{
      location:d.pickupLocation,city:d.pickupCity,address:d.pickupAddress,
      startAt:d.pickupStartAt?.toISOString()??null,endAt:d.pickupEndAt?.toISOString()??null,
      contactPerson:d.pickupContactPerson,contactPhone:d.pickupContactPhone,
      instructions:d.pickupInstructions,
     },
    },
   }});
   await tx.donationEvent.create({data:{donationId:id,actorId:donorId,type:'PUBLISHED'}});
   const published=await tx.donation.findFirst({where:{id,donorId},include:ownerInclude});
   if(!published)throw new DomainError('Donation changed during publication',409);
   return assessPublication(await this.snapshot(tx,published),now);
  },{isolationLevel:Prisma.TransactionIsolationLevel.ReadCommitted});
 }
 async isMatchingEligible(donationId:string,now:Date):Promise<boolean>{
  return prisma.$transaction(async tx=>{
   const d=await tx.donation.findUnique({where:{id:donationId},include:ownerInclude});
   if(!d)return false;
   return assessPublication(await this.snapshot(tx,d),now).matchingEligible;
  },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
 }
}

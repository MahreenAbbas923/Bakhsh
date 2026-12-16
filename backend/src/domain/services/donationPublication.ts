import type {AllergenDisclosure,FoodCategory,FoodUnit,DietaryType,StorageCondition,PackagingCondition} from '../repositories/DonationDraftRepository.js';

export type PublicationStatus='DRAFT'|'PENDING_REVIEW'|'AVAILABLE'|'ALLOCATED'|'COMPLETED'|'CANCELLED'|'REJECTED'|'EXPIRED';
/** A snapshot from the persistence layer, never taken from a request payload. */
export interface PublicationSnapshot {
 id:string;
 donorId:string;
 status:PublicationStatus;
 donorActive:boolean;
 donorRole:string;
 verificationStatus:'PENDING'|'APPROVED'|'REJECTED'|'NEEDS_INFO'|null;
 title:string;
 foodCategory:FoodCategory|null;
 description:string|null;
 quantity:number|null;
 unit:FoodUnit|null;
 dietaryType:DietaryType|null;
 allergens:string[];
 allergenDisclosure:AllergenDisclosure|null;
 preparedAt:Date|null;
 safeUseBy:Date|null;
 storageCondition:StorageCondition|null;
 storageDetails:string|null;
 packagingCondition:PackagingCondition|null;
 packagingDetails:string|null;
 handlingDeclaredAt:Date|null;
 pickupLocation:string|null;
 pickupCity:string|null;
 pickupAddress:string|null;
 pickupStartAt:Date|null;
 pickupEndAt:Date|null;
 pickupContactPerson:string|null;
 pickupContactPhone:string|null;
 pickupInstructions:string|null;
}
export interface PublicationCheck {
 donationId:string;
 status:PublicationStatus;
 foodSafetyComplete:boolean;
 donorEligible:boolean;
 readyToPublish:boolean;
 matchingEligible:boolean;
 issues:string[];
}
/** Donor statements are evidence of completeness, NOT independent food-safety certification. */
export function assessPublication(d:PublicationSnapshot,now:Date):PublicationCheck {
 const issues:string[]=[];
 const add=(condition:boolean,message:string)=>{if(!condition)issues.push(message);};
 const nonempty=(s:string|null)=>typeof s==='string'&&s.trim().length>0;
 add(nonempty(d.title),'Food name is required');
 add(d.foodCategory!==null,'Food category is required');
 // Description is optional in the existing Food Details contract.
 add(d.quantity!==null&&Number.isFinite(d.quantity)&&d.quantity>0,'Quantity must be greater than zero');
 add(d.unit!==null,'Quantity unit is required');
 add(d.dietaryType!==null,'Dietary classification is required');
 add(d.allergenDisclosure==='DECLARED'||d.allergenDisclosure==='NONE_KNOWN','Declare allergens explicitly or select none known');
 if(d.allergenDisclosure==='DECLARED')add(d.allergens.length>0,'Declared allergens cannot be empty');
 if(d.allergenDisclosure==='NONE_KNOWN')add(d.allergens.length===0,'None known cannot include named allergens');
 const food={
  prepared:d.preparedAt!==null,deadline:d.safeUseBy!==null,
  storage:d.storageCondition!==null,packaging:d.packagingCondition!==null,
  declaration:d.handlingDeclaredAt!==null,
 };
 add(food.prepared,'Preparation date and time are required');
 add(food.deadline,'Safe-use deadline is required');
 add(food.storage,'Storage condition is required');
 add(food.packaging,'Packaging condition is required');
 add(food.declaration,'Donor handling declaration is required');
 if(d.storageCondition==='OTHER')add(nonempty(d.storageDetails),'Describe other storage conditions');
 if(d.packagingCondition==='OTHER')add(nonempty(d.packagingDetails),'Describe other packaging conditions');
 if(d.preparedAt&&d.safeUseBy)add(d.safeUseBy.getTime()>d.preparedAt.getTime(),'Safe-use deadline must follow preparation');
 add(d.safeUseBy!==null&&d.safeUseBy.getTime()>now.getTime(),'Safe-use deadline must be in the future');
 add(nonempty(d.pickupLocation),'Pickup location is required');
 add(nonempty(d.pickupCity),'Pickup city is required');
 add(nonempty(d.pickupAddress),'Pickup address or landmark is required');
 add(d.pickupStartAt!==null,'Pickup start is required');
 add(d.pickupEndAt!==null,'Pickup end is required');
 add(nonempty(d.pickupContactPerson),'Pickup contact person is required');
 add(d.pickupContactPhone!==null&&/^\+[1-9]\d{7,14}$/.test(d.pickupContactPhone),'Valid pickup contact phone is required');
 if(d.pickupStartAt&&d.pickupEndAt){
  add(d.pickupEndAt.getTime()>d.pickupStartAt.getTime(),'Pickup end must follow pickup start');
  add(d.pickupEndAt.getTime()>now.getTime(),'Pickup window has expired');
 }
 if(d.pickupStartAt&&d.preparedAt)add(d.pickupStartAt.getTime()>=d.preparedAt.getTime(),'Pickup cannot start before preparation');
 if(d.pickupEndAt&&d.safeUseBy)add(d.pickupEndAt.getTime()<=d.safeUseBy.getTime(),'Pickup must end by safe-use deadline');
 const donorEligible=d.donorActive&&d.donorRole==='DONOR'&&d.verificationStatus==='APPROVED';
 if(!d.donorActive)issues.push('Account must be active');
 if(d.donorRole!=='DONOR')issues.push('Donation owner must be a donor');
 if(d.verificationStatus!=='APPROVED')issues.push('Approved donor verification is required');
 const foodSafetyComplete=food.prepared&&food.deadline&&food.storage&&food.packaging&&food.declaration&&
   d.safeUseBy!==null&&d.preparedAt!==null&&d.safeUseBy.getTime()>d.preparedAt.getTime()&&
   (d.storageCondition!=='OTHER'||nonempty(d.storageDetails))&&
   (d.packagingCondition!=='OTHER'||nonempty(d.packagingDetails));
 const readyToPublish=d.status==='DRAFT'&&issues.length===0;
 const matchingEligible=d.status==='AVAILABLE'&&issues.length===0;
 if(d.status!=='DRAFT'&&d.status!=='AVAILABLE')issues.push('Donation status does not allow publication or matching');
 return {donationId:d.id,status:d.status,foodSafetyComplete,donorEligible,readyToPublish,matchingEligible,issues};
}

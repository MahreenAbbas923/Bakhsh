import {apiDownload,apiGet,apiPatch,apiPost,apiUpload} from './client';
export const FOOD_CATEGORIES=['COOKED_MEALS','BAKERY','FRUITS','VEGETABLES','DAIRY','PACKAGED_FOOD','OTHER'] as const;
export const FOOD_UNITS=['KILOGRAMS','GRAMS','LITRES','MILLILITRES','PIECES','PACKS','PORTIONS'] as const;
export const DIETARY_TYPES=['VEGETARIAN','NON_VEGETARIAN'] as const;
export type FoodCategory=(typeof FOOD_CATEGORIES)[number];
export type FoodUnit=(typeof FOOD_UNITS)[number];
export type DietaryType=(typeof DIETARY_TYPES)[number];
export type AllergenDisclosure='DECLARED'|'NONE_KNOWN'|'UNKNOWN';
export interface FoodDetailsInput{
 foodName:string;foodCategory:FoodCategory;description:string|null;quantity:number;unit:FoodUnit;
 dietaryType:DietaryType;dietaryDetails:string|null;allergens:string[];
 allergenDisclosure?:AllergenDisclosure|null;
}
export interface FoodSafetyDetails {
 preparedAt:string;safeUseBy:string;
 storageCondition:'REFRIGERATED'|'FROZEN'|'ROOM_TEMPERATURE'|'OTHER';
 storageDetails:string|null;
 packagingCondition:'SEALED'|'PROPERLY_PACKED'|'OPEN_CONTAINER'|'OTHER';
 packagingDetails:string|null;
 handlingDeclaredAt:string;
}
export type FoodSafetyInput=Omit<FoodSafetyDetails,'handlingDeclaredAt'>&{handlingConfirmed:true};
export interface PickupDetails {
 pickupLocation:string;city:string;address:string;
 pickupStartAt:string;pickupEndAt:string;
 contactPerson:string;contactPhone:string;instructions:string|null;
}
export interface DonationDraft extends FoodDetailsInput{
 id:string;status:'DRAFT';createdAt:string;updatedAt:string;
 image:{id:string;filename:string;mimeType:string;sizeBytes:number}|null;
 foodSafety:FoodSafetyDetails|null;pickup:PickupDetails|null;
}
export const createDonationDraft=(data:FoodDetailsInput)=>apiPost<{data:DonationDraft}>('/donations/drafts',data);
export const updateDonationFoodDetails=(id:string,data:FoodDetailsInput)=>apiPatch<{data:DonationDraft}>(`/donations/${encodeURIComponent(id)}/food-details`,data);
export const getDonationDraft=(id:string)=>apiGet<{data:DonationDraft}>(`/donations/${encodeURIComponent(id)}`);
export const uploadDonationImage=(id:string,file:File)=>{
 const body=new FormData();body.append('image',file);
 return apiUpload<{data:DonationDraft}>(`/donations/${encodeURIComponent(id)}/image`,body);
};
export const getDonationImage=(id:string)=>apiDownload(`/donations/${encodeURIComponent(id)}/image`);

export const updateDonationFoodSafety=(id:string,data:FoodSafetyInput)=>apiPatch<{data:DonationDraft}>(`/donations/${encodeURIComponent(id)}/food-safety`,data);
export const updateDonationPickup=(id:string,data:PickupDetails)=>apiPatch<{data:DonationDraft}>(`/donations/${encodeURIComponent(id)}/pickup`,data);

export interface PublicationCheck {
 donationId:string;status:'DRAFT'|'PENDING_REVIEW'|'AVAILABLE'|'ALLOCATED'|'COMPLETED'|'CANCELLED'|'REJECTED'|'EXPIRED';
 foodSafetyComplete:boolean;donorEligible:boolean;readyToPublish:boolean;matchingEligible:boolean;issues:string[];
}
export const checkDonationPublication=(id:string)=>apiGet<{data:PublicationCheck}>(`/donations/${encodeURIComponent(id)}/publication-check`);
export const publishDonation=(id:string)=>apiPost<{data:PublicationCheck}>(`/donations/${encodeURIComponent(id)}/publish`,{});

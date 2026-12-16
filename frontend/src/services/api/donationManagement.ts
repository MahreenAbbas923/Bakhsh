import {apiGet,apiPost} from './client';
export type ManagedStatus='DRAFT'|'PENDING_REVIEW'|'AVAILABLE'|'ALLOCATED'|'COMPLETED'|'CANCELLED'|'REJECTED'|'EXPIRED';
export type ListStatus=ManagedStatus|'ALL';
export interface DonationSummary {
 id:string;foodName:string;status:ManagedStatus;effectivelyExpired:boolean;
 quantity:number|null;unit:string|null;foodCategory:string|null;city:string|null;
 safeUseBy:string|null;createdAt:string;updatedAt:string;cancelledAt:string|null;
}
export interface DonationDetails {
 donation:DonationSummary&{
  description:string|null;dietaryType:string|null;dietaryDetails:string|null;
  allergens:string[];allergenDisclosure:string|null;
  storageCondition:string|null;storageDetails:string|null;
  packagingCondition:string|null;packagingDetails:string|null;
  preparedAt:string|null;handlingDeclaredAt:string|null;
  pickupLocation:string|null;pickupAddress:string|null;
  pickupStartAt:string|null;pickupEndAt:string|null;
  contactPerson:string|null;contactPhone:string|null;instructions:string|null;
  cancellationReason:string|null;
 };
 events:{id:string;type:string;occurredAt:string;reason:string|null}[];
 allocations:{available:boolean;records:never[];message:string};
 delivery:{available:boolean;records:never[];message:string};
 passportAvailable:boolean;canEdit:boolean;canCancel:boolean;
}
export interface FoodSafetyPassport{
 id:string;donationId:string;donorName:string;submittedAt:string;
 snapshot:{
  schemaVersion:number;source:string;independentCertification:false;
  food:{name:string;category:string|null;description:string|null;quantity:string|null;unit:string|null;dietaryType:string|null;dietaryDetails:string|null;allergens:string[];allergenDisclosure:string|null};
  safety:{preparedAt:string|null;safeUseBy:string|null;storageCondition:string|null;storageDetails:string|null;packagingCondition:string|null;packagingDetails:string|null;handlingDeclaredAt:string|null};
  pickup:{location:string|null;city:string|null;address:string|null;startAt:string|null;endAt:string|null;contactPerson:string|null;contactPhone:string|null;instructions:string|null};
 };
 traceability:{events:{id:string;type:string;occurredAt:string;reason:string|null}[];pickupConfirmation:null;deliveryConfirmation:null;recipientConfirmation:null};
 notice:string;
}
export const getMyDonations=(filters:{status:ListStatus;search:string;limit?:number;offset?:number})=>{
 const params=new URLSearchParams({status:filters.status,search:filters.search,limit:String(filters.limit??20),offset:String(filters.offset??0)});
 return apiGet<{data:{items:DonationSummary[];total:number}}>(`/donations/mine?${params.toString()}`);
};
export const getDonationDetails=(id:string)=>apiGet<{data:DonationDetails}>(`/donations/${encodeURIComponent(id)}/details`);
export const cancelDonation=(id:string,reason:string)=>apiPost<{data:DonationDetails}>(`/donations/${encodeURIComponent(id)}/cancel`,{reason});
export const getDonationPassport=(id:string)=>apiGet<{data:FoodSafetyPassport}>(`/donations/${encodeURIComponent(id)}/passport`);

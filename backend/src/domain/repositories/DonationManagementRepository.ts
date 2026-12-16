export type DonationListStatus='ALL'|'DRAFT'|'PENDING_REVIEW'|'AVAILABLE'|'ALLOCATED'|'COMPLETED'|'CANCELLED'|'REJECTED'|'EXPIRED';
export interface DonationSummary {
 id:string;foodName:string;status:Exclude<DonationListStatus,'ALL'>;effectivelyExpired:boolean;
 quantity:number|null;unit:string|null;foodCategory:string|null;city:string|null;
 safeUseBy:string|null;createdAt:string;updatedAt:string;cancelledAt:string|null;
}
export interface DonationManagementDetail {
 donation:DonationSummary & {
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
 passportAvailable:boolean;
 canEdit:boolean;canCancel:boolean;
}
export interface PassportView {
 id:string;donationId:string;donorName:string;submittedAt:string;
 snapshot:unknown;
 traceability:{events:{id:string;type:string;occurredAt:string;reason:string|null}[];pickupConfirmation:null;deliveryConfirmation:null;recipientConfirmation:null};
 notice:string;
}
export interface DonationManagementRepository {
 list(donorId:string,filters:{status:DonationListStatus;search:string;limit:number;offset:number},now:Date):Promise<{items:DonationSummary[];total:number}>;
 detail(donorId:string,id:string,now:Date):Promise<DonationManagementDetail|null>;
 cancel(donorId:string,id:string,reason:string,now:Date):Promise<DonationManagementDetail|null>;
 passport(donorId:string,id:string):Promise<PassportView|null>;
}

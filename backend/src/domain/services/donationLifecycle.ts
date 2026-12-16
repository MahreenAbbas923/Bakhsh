import {DomainError} from '../errors/DomainError.js';
export type ManagedDonationStatus='DRAFT'|'PENDING_REVIEW'|'AVAILABLE'|'ALLOCATED'|'COMPLETED'|'CANCELLED'|'REJECTED'|'EXPIRED';
export const canEditDonation=(status:ManagedDonationStatus)=>status==='DRAFT';
export const canCancelDonation=(status:ManagedDonationStatus)=>status==='DRAFT'||status==='AVAILABLE';
export function assertCanCancelDonation(status:ManagedDonationStatus):void{
 if(canCancelDonation(status))return;
 if(status==='COMPLETED')throw new DomainError('Completed donations cannot be cancelled',409);
 if(status==='ALLOCATED')throw new DomainError('Allocated donations require a controlled allocation cancellation workflow',409);
 throw new DomainError('Donation cannot be cancelled in its current lifecycle stage',409);
}
export function isEffectivelyExpired(status:ManagedDonationStatus,safeUseBy:Date|null,now:Date):boolean {
 return status==='AVAILABLE'&&!!safeUseBy&&safeUseBy.getTime()<=now.getTime();
}

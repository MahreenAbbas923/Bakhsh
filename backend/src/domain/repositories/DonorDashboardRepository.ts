export type DonationDashboardStatus='DRAFT'|'PENDING_REVIEW'|'AVAILABLE'|'ALLOCATED'|'COMPLETED'|'CANCELLED'|'REJECTED'|'EXPIRED';
export type DonationDashboardEvent='CREATED'|'UPDATED'|'PUBLISHED'|'ALLOCATED'|'COMPLETED'|'CANCELLED';
export interface DonorDashboardTotals {total:number;available:number;allocated:number;completed:number}
export interface DonorDashboardAction {
 id:string;
 kind:'COMPLETE_DETAILS'|'AWAITING_REVIEW'|'SAFE_USE_DEADLINE'|'MISSING_DEADLINE'|'VERIFICATION_INFO';
 title:string;
 donationId:string|null;
 dueAt:string|null;
}
export interface DonorDashboardActivity {
 id:string;
 donationId:string;
 donationTitle:string;
 type:DonationDashboardEvent;
 occurredAt:string;
}
export interface DonorDashboardData {
 stats:DonorDashboardTotals;
 actions:DonorDashboardAction[];
 recentActivity:DonorDashboardActivity[];
}
export interface DonorDashboardRepository {
 getDashboard(donorId:string,at:Date):Promise<DonorDashboardData>;
}

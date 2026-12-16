import {apiGet} from './client';
export interface DashboardStats {total:number;available:number;allocated:number;completed:number}
export interface DashboardAction {
 id:string;
 kind:'COMPLETE_DETAILS'|'AWAITING_REVIEW'|'SAFE_USE_DEADLINE'|'MISSING_DEADLINE'|'VERIFICATION_INFO';
 title:string;donationId:string|null;dueAt:string|null;
}
export interface DashboardActivity {
 id:string;donationId:string;donationTitle:string;
 type:'CREATED'|'UPDATED'|'PUBLISHED'|'ALLOCATED'|'COMPLETED'|'CANCELLED';
 occurredAt:string;
}
export interface DonorDashboardResult {
 stats:DashboardStats;actions:DashboardAction[];recentActivity:DashboardActivity[];
}
export const getDonorDashboard=()=>apiGet<{data:DonorDashboardResult}>('/donors/dashboard');

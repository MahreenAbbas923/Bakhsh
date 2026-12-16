import {apiDownload,apiGet,apiPost} from './client';
export type VerificationStatus='PENDING'|'NEEDS_INFO'|'APPROVED'|'REJECTED';
export interface DocumentInfo {id:string;filename:string;mimeType:string;sizeBytes:number;uploadedAt:string}
export interface SubmissionHistory {id:string;actorId:string;notes:string;createdAt:string}
export interface DecisionHistory {id:string;reviewerId:string;previousStatus:VerificationStatus;newStatus:VerificationStatus;notes:string;createdAt:string}
export interface Verification {
 id:string;status:VerificationStatus;userId:string|null;organizationId:string|null;subjectOwnerId:string;supportingText:string|null;notes:string|null;reviewerId:string|null;reviewedAt:string|null;createdAt:string;
 documents:DocumentInfo[];submissions:SubmissionHistory[];decisions:DecisionHistory[];
}
export const getMyVerification=()=>apiGet<{data:{status:'NOT_SUBMITTED'|VerificationStatus;verification:Verification|null}}>('/verifications/me');
export const submitVerification=(supportingText:string)=>apiPost<{data:Verification}>('/verifications/me',{supportingText});
export function uploadVerificationDocument(file:File){const form=new FormData();form.append('document',file);return apiPost<{data:DocumentInfo}>('/verifications/me/documents',form);}
export const getVerificationList=()=>apiGet<{data:{id:string;status:VerificationStatus;userId:string|null;organizationId:string|null;subjectOwnerId:string}[]}>('/admin/verifications');
export const getVerificationDetails=(id:string)=>apiGet<{data:Verification}>(`/admin/verifications/${encodeURIComponent(id)}`);
export const decideVerification=(id:string,decision:VerificationStatus,notes:string)=>apiPost<{data:{id:string;status:VerificationStatus}}>(`/admin/verifications/${encodeURIComponent(id)}/decision`,{decision,notes});
export const downloadVerificationDocument=(verificationId:string,documentId:string)=>apiDownload(`/verifications/${encodeURIComponent(verificationId)}/documents/${encodeURIComponent(documentId)}`);

export type VerificationStatus='PENDING'|'NEEDS_INFO'|'APPROVED'|'REJECTED';
export interface VerificationDocumentInfo {id:string;filename:string;mimeType:string;sizeBytes:number;uploadedAt:string}
export interface VerificationSubmissionHistory {id:string;actorId:string;notes:string;createdAt:string}
export interface VerificationDecisionHistory {id:string;reviewerId:string;previousStatus:VerificationStatus;newStatus:VerificationStatus;notes:string;createdAt:string}
export interface VerificationDetails {
 id:string;status:VerificationStatus;userId:string|null;organizationId:string|null;subjectOwnerId:string;
 supportingText:string|null;notes:string|null;reviewerId:string|null;reviewedAt:string|null;
 createdAt:string;documents:VerificationDocumentInfo[];submissions:VerificationSubmissionHistory[];decisions:VerificationDecisionHistory[];
}
export interface StoredDocument extends VerificationDocumentInfo {verificationId:string;storageName:string;subjectOwnerId:string}
export interface VerificationRepository {
 getMine(userId:string):Promise<VerificationDetails|null>;
 submit(userId:string,note:string):Promise<VerificationDetails|null>;
 getDetails(id:string):Promise<VerificationDetails|null>;
 attachDocument(userId:string,verificationId:string,info:{filename:string;storageName:string;mimeType:string;sizeBytes:number}):Promise<VerificationDocumentInfo|null>;
 findDocument(verificationId:string,documentId:string):Promise<StoredDocument|null>;
}

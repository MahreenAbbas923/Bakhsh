import type { RoleName } from '../enums/role.js';
export interface PrivateUserProfile {id:string;fullName:string;email:string;phone:string;role:RoleName}
export interface OrganizationProfile {id:string;ownerId:string;name:string;type:'DONOR'|'NGO';contactPerson:string;contactPhone:string;address:string|null;city:string;registrationNumber:string|null}
export interface VolunteerPrivateProfile {id:string;userId:string;availability:boolean;vehicleType:string|null}
export type Decision='APPROVED'|'REJECTED'|'NEEDS_INFO';
export interface VerificationRecord {id:string;status:'PENDING'|'APPROVED'|'REJECTED'|'NEEDS_INFO';userId:string|null;organizationId:string|null;subjectOwnerId:string}
export interface AuthorizationRepository {
 getPrivateUser(id:string):Promise<PrivateUserProfile|null>;
 updatePrivateUser(id:string,input:{fullName?:string;phone?:string}):Promise<PrivateUserProfile|null>;
 getOrganization(id:string):Promise<OrganizationProfile|null>;
 updateOrganization(id:string,ownerId:string,input:{name?:string;contactPhone?:string;address?:string;city?:string}):Promise<OrganizationProfile|null>;
 getVolunteerByUser(userId:string):Promise<VolunteerPrivateProfile|null>;
 updateVolunteerByUser(userId:string,input:{availability:boolean}):Promise<VolunteerPrivateProfile|null>;
 listVerifications():Promise<VerificationRecord[]>;
 getVerification(id:string):Promise<VerificationRecord|null>;
 decideVerification(id:string,reviewerId:string,expectedStatus:'PENDING'|'NEEDS_INFO',decision:Decision,notes:string):Promise<boolean>;
}

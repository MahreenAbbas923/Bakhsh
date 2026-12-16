import type {RoleName} from '../enums/role.js';
export interface ProfileUser {id:string;fullName:string;email:string;phone:string;address:string|null;city:string|null;role:RoleName}
export interface ProfileOrganization {id:string;name:string;type:'DONOR'|'NGO';contactPerson:string;contactPhone:string;address:string|null;city:string;registrationNumber:string|null;capacityKg:string|null}
export interface ProfileVolunteer {availability:boolean;vehicleType:string|null}
export interface CompleteProfile {user:ProfileUser;donorType:'INDIVIDUAL'|'ORGANIZATION'|null;organization:ProfileOrganization|null;volunteer:ProfileVolunteer|null}
export interface ProfileChanges {
 fullName?:string;phone?:string;address?:string|null;city?:string|null;
 organization?:{name?:string;contactPerson?:string;contactPhone?:string;address?:string;city?:string;registrationNumber?:string|null};
 volunteer?:{availability?:boolean;vehicleType?:string|null};
}
export interface ProfileRepository {
 get(userId:string):Promise<CompleteProfile|null>;
 update(userId:string,role:RoleName,changes:ProfileChanges):Promise<CompleteProfile|null>;
}

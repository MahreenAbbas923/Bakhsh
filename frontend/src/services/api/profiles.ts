import {apiGet,apiPatch} from './client';
export type Role='DONOR'|'NGO'|'VOLUNTEER'|'ADMIN';
export interface ProfileUser {id:string;fullName:string;email:string;phone:string;address:string|null;city:string|null;role:Role}
export interface ProfileOrganization {id:string;name:string;type:'DONOR'|'NGO';contactPerson:string;contactPhone:string;address:string|null;city:string;registrationNumber:string|null;capacityKg:string|null}
export interface ProfileVolunteer {availability:boolean;vehicleType:string|null}
export interface Profile {user:ProfileUser;donorType:'INDIVIDUAL'|'ORGANIZATION'|null;organization:ProfileOrganization|null;volunteer:ProfileVolunteer|null}
export interface ProfileUpdate {fullName?:string;phone?:string;address?:string|null;city?:string|null;organization?:{name?:string;contactPerson?:string;contactPhone?:string;address?:string;city?:string;registrationNumber?:string|null};volunteer?:{availability?:boolean;vehicleType?:string|null}}
export const getMyProfile=()=>apiGet<{data:Profile}>('/profiles/me');
export const updateMyProfile=(changes:ProfileUpdate)=>apiPatch<{data:Profile}>('/profiles/me',changes);

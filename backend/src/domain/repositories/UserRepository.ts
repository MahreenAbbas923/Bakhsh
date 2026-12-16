import type { RoleName } from '../enums/role.js';
export type PublicRole=Exclude<RoleName,'ADMIN'>;
export interface OrganizationRegistration {name:string;contactPerson:string;contactPhone:string;address:string;city:string;registrationNumber?:string}
export interface NewUser {email:string;passwordHash:string;fullName:string;phone:string;role:PublicRole;organization?:OrganizationRegistration}
export interface UserRecord {id:string;email:string;fullName:string;phone:string;role:RoleName;passwordHash:string}
export interface UserRepository {findByEmail(email:string):Promise<UserRecord|null>;createRegistration(user:NewUser):Promise<UserRecord>}
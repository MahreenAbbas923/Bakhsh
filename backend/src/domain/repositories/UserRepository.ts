import type { RoleName } from '../enums/role.js';
export interface NewUser { email: string; passwordHash: string; fullName: string; role: RoleName; }
export interface UserRecord { id: string; email: string; fullName: string; role: RoleName; passwordHash: string; }
export interface UserRepository { findByEmail(email:string):Promise<UserRecord | null>; create(user:NewUser):Promise<UserRecord>; }
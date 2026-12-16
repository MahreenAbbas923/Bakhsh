import bcrypt from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { DomainError } from '../../domain/errors/DomainError.js';
import type { UserRepository } from '../../domain/repositories/UserRepository.js';
import type { AuthRepository } from '../../domain/repositories/AuthRepository.js';
import type { TokenIssuer } from '../interfaces/TokenIssuer.js';
import type { LoginInput } from '../dto/auth.js';
export class LoginUser {
 constructor(private users:UserRepository,private auth:AuthRepository,private tokens:TokenIssuer){}
 async execute(input:LoginInput){
  const user=await this.users.findByEmail(input.email);
  // A constant bcrypt work factor for missing accounts reduces user enumeration via timing.
  const dummy='$2b$12$C6UzMDM.H6dfI/f/IKcEeO.R/KSiDbL9nq1unSOM.7G7GkTbxkv5O';
  const valid=await bcrypt.compare(input.password,user?.passwordHash??dummy);
  if(!user||!valid)throw new DomainError('Invalid email or password',401);
  const sessionId=randomUUID();
  const {accessToken,expiresAt}=this.tokens.issue(user.id,user.role,sessionId);
  await this.auth.createSession(user.id,sessionId,expiresAt);
  return {accessToken,tokenType:'Bearer' as const,expiresAt:expiresAt.toISOString(),user:{id:user.id,email:user.email,phone:user.phone,fullName:user.fullName,role:user.role}};
 }
}

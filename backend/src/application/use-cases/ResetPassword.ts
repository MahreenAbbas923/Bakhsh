import {createHash} from 'node:crypto';
import bcrypt from 'bcrypt';
import {DomainError} from '../../domain/errors/DomainError.js';
import type {AuthRepository} from '../../domain/repositories/AuthRepository.js';
import type {ResetPasswordInput} from '../dto/auth.js';
export class ResetPassword {
 constructor(private auth:AuthRepository){}
 async execute(input:ResetPasswordInput){
  const hash=createHash('sha256').update(input.token).digest('hex');
  const passwordHash=await bcrypt.hash(input.password,12);
  const success=await this.auth.consumeResetToken(hash,passwordHash,new Date());
  if(!success)throw new DomainError('Invalid or expired reset link',400);
 }
}

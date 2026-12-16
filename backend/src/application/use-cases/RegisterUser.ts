import bcrypt from 'bcrypt';
import { DomainError } from '../../domain/errors/DomainError.js';
import type { UserRepository } from '../../domain/repositories/UserRepository.js';
import type { RegisterUserInput } from '../dto/user.js';
export class RegisterUser {
 constructor(private readonly users:UserRepository){}
 async execute(input:RegisterUserInput){
  if(!['DONOR','NGO','VOLUNTEER'].includes(input.role))throw new DomainError('Role not allowed');
  if(await this.users.findByEmail(input.email))throw new DomainError('Email already registered',409);
  const passwordHash=await bcrypt.hash(input.password,12);
  const user=await this.users.createRegistration({
   email:input.email,phone:input.phone,fullName:input.fullName,
   role:input.role,passwordHash,organization:input.organization,
  });
  return {id:user.id,email:user.email,phone:user.phone,fullName:user.fullName,role:user.role};
 }
}
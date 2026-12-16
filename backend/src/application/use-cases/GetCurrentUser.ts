import { DomainError } from '../../domain/errors/DomainError.js';
import type { AuthRepository } from '../../domain/repositories/AuthRepository.js';
export class GetCurrentUser {constructor(private auth:AuthRepository){}
 async execute(id:string){const user=await this.auth.findUserById(id);
  if(!user)throw new DomainError('Session is no longer valid',401);
  return {id:user.id,email:user.email,phone:user.phone,fullName:user.fullName,role:user.role};
 }
}

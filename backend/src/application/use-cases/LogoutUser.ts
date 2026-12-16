import type { AuthRepository } from '../../domain/repositories/AuthRepository.js';
export class LogoutUser {constructor(private auth:AuthRepository){}
 async execute(userId:string,sessionId:string){await this.auth.revokeSession(userId,sessionId);}
}

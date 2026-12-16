import {randomBytes,createHash} from 'node:crypto';
import type {UserRepository} from '../../domain/repositories/UserRepository.js';
import type {AuthRepository} from '../../domain/repositories/AuthRepository.js';
import type {ResetLinkSink} from '../interfaces/ResetLinkSink.js';
import type {ForgotPasswordInput} from '../dto/auth.js';
export class RequestPasswordReset {
 constructor(private users:UserRepository,private auth:AuthRepository,private sink:ResetLinkSink){}
 async execute(input:ForgotPasswordInput){
  const user=await this.users.findByEmail(input.email);
  if(user){
   const token=randomBytes(32).toString('hex');
   await this.auth.createResetToken(user.id,createHash('sha256').update(token).digest('hex'),new Date(Date.now()+15*60*1000));
   await this.sink.deliver(user.email,token);
  }
 }
}

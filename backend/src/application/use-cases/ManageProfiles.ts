import {DomainError} from '../../domain/errors/DomainError.js';
import type {ProfileRepository} from '../../domain/repositories/ProfileRepository.js';
import type {Actor} from '../../domain/services/authorization.js';
import type {ProfileUpdate} from '../dto/profile.js';
export class ManageProfiles {
 constructor(private readonly profiles:ProfileRepository){}
 async get(actor:Actor){
  const profile=await this.profiles.get(actor.id);
  if(!profile||profile.user.role!==actor.role)throw new DomainError('Profile not found',404);
  return profile;
 }
 async update(actor:Actor,changes:ProfileUpdate){
  const current=await this.get(actor);
  if(changes.organization&&(actor.role==='VOLUNTEER'||actor.role==='ADMIN'||!current.organization))
   throw new DomainError('Organization updates are not permitted',403);
  if(changes.volunteer&&actor.role!=='VOLUNTEER')throw new DomainError('Volunteer updates are not permitted',403);
  const updated=await this.profiles.update(actor.id,actor.role,changes);
  if(!updated)throw new DomainError('Profile no longer available',409);
  return updated;
 }
}

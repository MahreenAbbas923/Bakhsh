import {DomainError} from '../../domain/errors/DomainError.js';
import {assertOwnership,assertRole,assertVerificationDecision,type Actor} from '../../domain/services/authorization.js';
import type {AuthorizationRepository} from '../../domain/repositories/AuthorizationRepository.js';
import type {z} from 'zod';
import type {donorUpdateSchema,organizationUpdateSchema,volunteerUpdateSchema,verificationDecisionSchema} from '../dto/authorization.js';
export class AuthorizeResources {
 constructor(private readonly repo:AuthorizationRepository){}
 async donorProfile(actor:Actor,id:string){
  assertRole(actor,['DONOR']);assertOwnership(actor,id);
  const profile=await this.repo.getPrivateUser(id);
  if(!profile||profile.role!=='DONOR')throw new DomainError('Resource not found',404);
  return profile;
 }
 async updateDonor(actor:Actor,id:string,changes:z.infer<typeof donorUpdateSchema>){
  await this.donorProfile(actor,id);
  const changed=await this.repo.updatePrivateUser(id,changes);
  if(!changed)throw new DomainError('Resource not found',404);
  return changed;
 }
 async organization(actor:Actor,id:string){
  assertRole(actor,['NGO']);
  const org=await this.repo.getOrganization(id);
  if(!org||org.type!=='NGO')throw new DomainError('Resource not found',404);
  assertOwnership(actor,org.ownerId);
  return org;
 }
 async updateOrganization(actor:Actor,id:string,changes:z.infer<typeof organizationUpdateSchema>){
  const org=await this.organization(actor,id);
  const changed=await this.repo.updateOrganization(id,org.ownerId,changes);
  if(!changed)throw new DomainError('Resource not found',404);
  return changed;
 }
 async volunteer(actor:Actor,id:string){
  assertRole(actor,['VOLUNTEER']);assertOwnership(actor,id);
  const profile=await this.repo.getVolunteerByUser(id);
  if(!profile)throw new DomainError('Resource not found',404);
  return profile;
 }
 async updateVolunteer(actor:Actor,id:string,changes:z.infer<typeof volunteerUpdateSchema>){
  await this.volunteer(actor,id);
  const changed=await this.repo.updateVolunteerByUser(id,changes);
  if(!changed)throw new DomainError('Resource not found',404);
  return changed;
 }
 async listVerifications(actor:Actor){assertRole(actor,['ADMIN']);return this.repo.listVerifications();}
 async decideVerification(actor:Actor,id:string,changes:z.infer<typeof verificationDecisionSchema>){
  assertRole(actor,['ADMIN']);
  const record=await this.repo.getVerification(id);
  if(!record)throw new DomainError('Resource not found',404);
  assertVerificationDecision(actor,record.subjectOwnerId);
  if(!['PENDING','NEEDS_INFO'].includes(record.status))throw new DomainError('Verification already finalized',409);
  const success=await this.repo.decideVerification(id,actor.id,record.status as 'PENDING'|'NEEDS_INFO',changes.decision,changes.notes);
  if(!success)throw new DomainError('Verification changed; retry review',409);
  return {id,status:changes.decision};
 }
}

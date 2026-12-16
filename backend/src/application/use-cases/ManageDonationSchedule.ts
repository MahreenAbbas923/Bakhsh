import {DomainError} from '../../domain/errors/DomainError.js';
import type {Actor} from '../../domain/services/authorization.js';
import type {DonationDraftRepository,FoodSafetyInput,PickupDetails,DonationDraft} from '../../domain/repositories/DonationDraftRepository.js';
import {assertSafetyTimes,assertPickupTimes} from '../../domain/services/donationSchedule.js';

export class ManageDonationSchedule {
 constructor(private readonly repository:DonationDraftRepository){}
 private donor(actor:Actor|undefined):string{
  if(!actor)throw new DomainError('Authentication required',401);
  if(actor.role!=='DONOR')throw new DomainError('Insufficient permission',403);
  return actor.id;
 }
 async saveSafety(actor:Actor|undefined,id:string,safety:FoodSafetyInput,now=new Date()):Promise<DonationDraft>{
  const userId=this.donor(actor),draft=await this.repository.getOwned(userId,id);
  if(!draft)throw new DomainError('Donation draft not found',404);
  assertSafetyTimes(safety.preparedAt,safety.safeUseBy);
  const updatedSafety={...safety,handlingDeclaredAt:now.toISOString()};
  // Previous pickup remains immutable if changed safety would invalidate it;
  // user must explicitly revise pickup first rather than silently changing a window.
  if(draft.pickup)assertPickupTimes(draft.pickup,updatedSafety,now);
  const updated=await this.repository.updateSafety(userId,id,safety);
  if(!updated)throw new DomainError('Donation draft not found',404);
  return updated;
 }
 async savePickup(actor:Actor|undefined,id:string,pickup:PickupDetails,now=new Date()):Promise<DonationDraft>{
  const userId=this.donor(actor),draft=await this.repository.getOwned(userId,id);
  if(!draft)throw new DomainError('Donation draft not found',404);
  if(!draft.foodSafety)throw new DomainError('Complete Food Safety before pickup details',409);
  assertPickupTimes(pickup,draft.foodSafety,now);
  const updated=await this.repository.updatePickup(userId,id,pickup);
  if(!updated)throw new DomainError('Donation draft not found',404);
  return updated;
 }
}

import {DomainError} from '../../domain/errors/DomainError.js';
import type {Actor} from '../../domain/services/authorization.js';
import type {DonationPublicationRepository} from '../../domain/repositories/DonationPublicationRepository.js';
import {assessPublication} from '../../domain/services/donationPublication.js';
export class PublishDonation {
 constructor(private readonly repository:DonationPublicationRepository){}
 private donor(actor:Actor|undefined){
  if(!actor)throw new DomainError('Authentication required',401);
  if(actor.role!=='DONOR')throw new DomainError('Insufficient permission',403);
  return actor.id;
 }
 async validate(actor:Actor|undefined,id:string,at=new Date()){
  const donorId=this.donor(actor);
  const snapshot=await this.repository.getOwnedSnapshot(donorId,id);
  if(!snapshot)throw new DomainError('Donation not found',404);
  return assessPublication(snapshot,at);
 }
 async publish(actor:Actor|undefined,id:string,at=new Date()){
  const donorId=this.donor(actor);
  const updated=await this.repository.publishOwned(donorId,id,at);
  if(!updated)throw new DomainError('Donation not found',404);
  if(updated.status!=='AVAILABLE'){
   throw new DomainError(updated.issues.length?updated.issues.join('; '):'Donation is not publishable',409);
  }
  return updated;
 }
}

import {DomainError} from '../../domain/errors/DomainError.js';
import type {Actor} from '../../domain/services/authorization.js';
import type {DonationListStatus,DonationManagementRepository} from '../../domain/repositories/DonationManagementRepository.js';
export class ManageDonorDonations{
 constructor(private readonly repo:DonationManagementRepository){}
 private identity(actor:Actor|undefined):string{
  if(!actor)throw new DomainError('Authentication required',401);
  if(actor.role!=='DONOR')throw new DomainError('Insufficient permission',403);
  return actor.id;
 }
 list(actor:Actor|undefined,query:{status:DonationListStatus;search:string;limit:number;offset:number},now=new Date()){
  return this.repo.list(this.identity(actor),query,now);
 }
 async detail(actor:Actor|undefined,id:string,now=new Date()){
  const found=await this.repo.detail(this.identity(actor),id,now);
  if(!found)throw new DomainError('Donation not found',404);
  return found;
 }
 async cancel(actor:Actor|undefined,id:string,reason:string,now=new Date()){
  const found=await this.repo.cancel(this.identity(actor),id,reason,now);
  if(!found)throw new DomainError('Donation not found',404);
  return found;
 }
 async passport(actor:Actor|undefined,id:string){
  const found=await this.repo.passport(this.identity(actor),id);
  if(!found)throw new DomainError('Food Safety Passport not found',404);
  return found;
 }
}

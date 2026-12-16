import {DomainError} from '../../domain/errors/DomainError.js';
import type {Actor} from '../../domain/services/authorization.js';
import type {DonationDraftRepository,FoodDetails,DonationDraft} from '../../domain/repositories/DonationDraftRepository.js';
import type {UploadedVerificationFile,PrivateFileStorage} from '../interfaces/PrivateFileStorage.js';
export class ManageDonationDraft {
 constructor(private readonly repository:DonationDraftRepository,private readonly files:PrivateFileStorage){}
 private donor(actor:Actor|undefined):string {
  if(!actor)throw new DomainError('Authentication required',401);
  if(actor.role!=='DONOR')throw new DomainError('Insufficient permission',403);
  return actor.id;
 }
 async create(actor:Actor|undefined,details:FoodDetails):Promise<DonationDraft>{
  return this.repository.create(this.donor(actor),details);
 }
 async get(actor:Actor|undefined,id:string):Promise<DonationDraft>{
  const draft=await this.repository.getOwned(this.donor(actor),id);
  if(!draft)throw new DomainError('Donation draft not found',404);
  return draft;
 }
 async update(actor:Actor|undefined,id:string,details:FoodDetails):Promise<DonationDraft>{
  const draft=await this.repository.updateOwned(this.donor(actor),id,details);
  if(!draft)throw new DomainError('Donation draft not found or not editable',404);
  return draft;
 }
 async uploadImage(actor:Actor|undefined,id:string,file:UploadedVerificationFile|undefined):Promise<DonationDraft>{
  const donorId=this.donor(actor);
  if(!file)throw new DomainError('Food image is required',400);
  // Verify ownership and DRAFT before saving a file.
  await this.get(actor,id);
  const saved=await this.files.save(file);
  let result;
  try{
   result=await this.repository.setImage(donorId,id,{storageName:saved.storageName,filename:saved.filename,mimeType:saved.mimeType,sizeBytes:saved.sizeBytes});
   if(!result)throw new DomainError('Donation draft not found or not editable',404);
  }catch(error){
   await this.files.remove(saved.storageName).catch(()=>{});
   throw error;
  }
  // Best effort cleanup; if it fails, a private orphan remains rather than a broken DB pointer.
  if(result.oldStorageName)await this.files.remove(result.oldStorageName).catch(()=>{});
  return result.draft;
 }
 async downloadImage(actor:Actor|undefined,id:string):Promise<{mimeType:string;data:Buffer}>{
  const image=await this.repository.getOwnedImage(this.donor(actor),id);
  if(!image)throw new DomainError('Donation image not found',404);
  return {mimeType:image.mimeType,data:await this.files.read(image.storageName)};
 }
}

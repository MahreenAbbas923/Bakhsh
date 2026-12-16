import {DomainError} from '../../domain/errors/DomainError.js';
import {assertRole,type Actor} from '../../domain/services/authorization.js';
import type {VerificationRepository} from '../../domain/repositories/VerificationRepository.js';
import type {PrivateFileStorage,UploadedVerificationFile} from '../interfaces/PrivateFileStorage.js';
export class ManageVerification{
 constructor(private readonly repo:VerificationRepository,private readonly storage:PrivateFileStorage){}
 async mine(actor:Actor){
  assertRole(actor,['DONOR','NGO','VOLUNTEER']);
  const verification=await this.repo.getMine(actor.id);
  return {status:verification?.status??'NOT_SUBMITTED',verification};
 }
 async submit(actor:Actor,supportingText:string){
  assertRole(actor,['DONOR','NGO','VOLUNTEER']);
  const saved=await this.repo.submit(actor.id,supportingText);
  if(!saved)throw new DomainError('A verification is already pending or finalized',409);
  return saved;
 }
 async adminDetails(actor:Actor,id:string){
  assertRole(actor,['ADMIN']);
  const data=await this.repo.getDetails(id);
  if(!data)throw new DomainError('Verification not found',404);
  return data;
 }
 async upload(actor:Actor,file:UploadedVerificationFile|undefined){
  assertRole(actor,['DONOR','NGO','VOLUNTEER']);
  if(!file)throw new DomainError('A document file is required',400);
  const v=await this.repo.getMine(actor.id);
  if(!v||!['PENDING','NEEDS_INFO'].includes(v.status))throw new DomainError('Submit verification before uploading a document',409);
  if(v.documents.length>=5)throw new DomainError('Maximum five documents allowed',400);
  const saved=await this.storage.save(file);
  try{
   const metadata=await this.repo.attachDocument(actor.id,v.id,saved);
   if(!metadata)throw new DomainError('Document could not be attached to this verification',409);
   return metadata;
  }catch(error){await this.storage.remove(saved.storageName).catch(()=>{});throw error;}
 }
 async download(actor:Actor,verificationId:string,documentId:string){
  const document=await this.repo.findDocument(verificationId,documentId);
  if(!document)throw new DomainError('Document not found',404);
  if(actor.role!=='ADMIN'&&actor.id!==document.subjectOwnerId)throw new DomainError('Resource is not accessible',403);
  const data=await this.storage.read(document.storageName);
  return {filename:document.filename,mimeType:document.mimeType,data};
 }
}

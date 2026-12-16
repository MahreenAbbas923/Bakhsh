import {resolve} from 'node:path';
import {DomainError} from '../../domain/errors/DomainError.js';
import {LocalVerificationStorage,detectDocumentType} from './LocalVerificationStorage.js';
import type {PrivateFileStorage,UploadedVerificationFile} from '../../application/interfaces/PrivateFileStorage.js';
/** Reuses existing restricted local storage, file names and filesystem access controls. */
export class LocalDonationImageStorage implements PrivateFileStorage {
 private readonly storage:LocalVerificationStorage;
 constructor(directory=resolve(process.cwd(),'.local','donation-images')){
  this.storage=new LocalVerificationStorage(directory);
 }
 async save(file:UploadedVerificationFile){
  const signature=detectDocumentType(file.buffer);
  if(!signature||!['image/png','image/jpeg'].includes(signature.mimeType)||signature.mimeType!==file.mimetype){
   throw new DomainError('Only genuine PNG and JPEG images are permitted',400);
  }
  return this.storage.save(file); // existing 5 MiB limit and UUID-based private filename
 }
 read(name:string){return this.storage.read(name);}
 remove(name:string){return this.storage.remove(name);}
}

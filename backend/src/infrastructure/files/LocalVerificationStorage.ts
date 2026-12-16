import {randomUUID} from 'node:crypto';
import {mkdir,open,readFile,unlink} from 'node:fs/promises';
import {resolve,join,basename} from 'node:path';
import {DomainError} from '../../domain/errors/DomainError.js';
import type {PrivateFileStorage,UploadedVerificationFile} from '../../application/interfaces/PrivateFileStorage.js';
const MAX_BYTES=5*1024*1024;
export function detectDocumentType(data:Buffer):{mimeType:string;extension:string}|null{
 if(data.length>=5&&data.subarray(0,5).toString('ascii')==='%PDF-')return {mimeType:'application/pdf',extension:'pdf'};
 if(data.length>=8&&data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return {mimeType:'image/png',extension:'png'};
 if(data.length>=4&&data[0]===0xff&&data[1]===0xd8&&data[2]===0xff)return {mimeType:'image/jpeg',extension:'jpg'};
 return null;
}
export class LocalVerificationStorage implements PrivateFileStorage{
 private readonly directory:string;
 constructor(directory=resolve(process.cwd(),'.local','verification-documents')){this.directory=directory;}
 async save(file:UploadedVerificationFile){
  if(file.size<1||file.size>MAX_BYTES||file.buffer.length!==file.size)throw new DomainError('File must be 1 byte to 5 MB',400);
  const detected=detectDocumentType(file.buffer);
  if(!detected||file.mimetype!==detected.mimeType)throw new DomainError('Only valid PDF, PNG and JPEG files are accepted',400);
  const filename=basename(file.originalname.replace(/\\/g,'/')).replace(/[^a-zA-Z0-9._ -]/g,'_').slice(0,150)||'document';
  const storageName=`${randomUUID()}.${detected.extension}`;
  await mkdir(this.directory,{recursive:true,mode:0o700});
  const handle=await open(join(this.directory,storageName),'wx',0o600);
  try{await handle.writeFile(file.buffer);}finally{await handle.close();}
  return {filename,storageName,mimeType:detected.mimeType,sizeBytes:file.size};
 }
 private path(storageName:string){
  if(!/^[0-9a-f-]{36}\.(pdf|png|jpg)$/.test(storageName))throw new DomainError('Invalid document reference',400);
  return join(this.directory,storageName);
 }
 async read(storageName:string){return readFile(this.path(storageName));}
 async remove(storageName:string){await unlink(this.path(storageName));}
}

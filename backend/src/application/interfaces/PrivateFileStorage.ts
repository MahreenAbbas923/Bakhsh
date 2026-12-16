export interface UploadedVerificationFile {originalname:string;buffer:Buffer;mimetype:string;size:number}
export interface PrivateFileStorage {
 save(file:UploadedVerificationFile):Promise<{filename:string;storageName:string;mimeType:string;sizeBytes:number}>;
 read(storageName:string):Promise<Buffer>;
 remove(storageName:string):Promise<void>;
}

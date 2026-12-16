import {Prisma} from '@prisma/client';
import {prisma} from '../prisma/client.js';
import type {VerificationRepository,VerificationDetails,StoredDocument,VerificationDocumentInfo} from '../../../domain/repositories/VerificationRepository.js';

const detailInclude={
 organization:{select:{ownerId:true}},
 documents:{orderBy:{uploadedAt:'asc' as const}},
 submissionEvents:{orderBy:{createdAt:'asc' as const}},
 auditEntries:{orderBy:{createdAt:'asc' as const}},
} as const;
type Detailed=Prisma.VerificationGetPayload<{include:typeof detailInclude}>;
function mapDetails(v:Detailed):VerificationDetails{
 return {
  id:v.id,status:v.status,userId:v.userId,organizationId:v.organizationId,
  subjectOwnerId:v.userId??v.organization!.ownerId,
  supportingText:v.supportingText,notes:v.notes,reviewerId:v.reviewerId,
  reviewedAt:v.reviewedAt?.toISOString()??null,createdAt:v.createdAt.toISOString(),
  documents:v.documents.map(d=>({id:d.id,filename:d.filename,mimeType:d.mimeType,sizeBytes:d.sizeBytes,uploadedAt:d.uploadedAt.toISOString()})),
  submissions:v.submissionEvents.map(e=>({id:e.id,actorId:e.actorId,notes:e.notes,createdAt:e.createdAt.toISOString()})),
  decisions:v.auditEntries.map(e=>({id:e.id,reviewerId:e.reviewerId,previousStatus:e.previousStatus,newStatus:e.newStatus,notes:e.notes,createdAt:e.createdAt.toISOString()})),
 };
}
export class PrismaVerificationRepository implements VerificationRepository{
 async getMine(userId:string){
  const v=await prisma.verification.findFirst({
   where:{OR:[{userId},{organization:{ownerId:userId}}]},
   include:detailInclude,orderBy:{createdAt:'desc'},
  });
  return v?mapDetails(v):null;
 }
 async submit(userId:string,note:string){
  const id=await prisma.$transaction(async tx=>{
   const account=await tx.user.findFirst({where:{id:userId,isActive:true},include:{role:true,organizations:{orderBy:{createdAt:'asc'},take:1}}});
   if(!account||account.role.name==='ADMIN')return null;
   const organization=(account.role.name==='NGO'||account.role.name==='DONOR')?account.organizations[0]:undefined;
   if(account.role.name==='NGO'&&!organization)return null;
   // Serialize requests by locking the identity before consulting for an existing submission.
   await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
   const where=organization?{organizationId:organization.id}:{userId};
   const existing=await tx.verification.findFirst({where,orderBy:{createdAt:'desc'}});
   if(existing){
    if(existing.status!=='NEEDS_INFO')return null;
    const changed=await tx.verification.updateMany({where:{id:existing.id,status:'NEEDS_INFO'},data:{status:'PENDING',supportingText:note,reviewerId:null,reviewedAt:null,notes:null}});
    if(changed.count!==1)return null;
    await tx.verificationSubmissionEvent.create({data:{verificationId:existing.id,actorId:userId,notes:note}});
    return existing.id;
   }
   const created=await tx.verification.create({
    data:{status:'PENDING',supportingText:note,...(organization?{organizationId:organization.id}:{userId}),
     submissionEvents:{create:{actorId:userId,notes:note}},
    },select:{id:true},
   });
   return created.id;
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
  return id?this.getDetails(id):null;
 }
 async getDetails(id:string){
  const v=await prisma.verification.findUnique({where:{id},include:detailInclude});
  return v?mapDetails(v):null;
 }
 async attachDocument(userId:string,verificationId:string,info:{filename:string;storageName:string;mimeType:string;sizeBytes:number}):Promise<VerificationDocumentInfo|null>{
  return prisma.$transaction(async tx=>{
   const v=await tx.verification.findUnique({where:{id:verificationId},include:{organization:{select:{ownerId:true}},_count:{select:{documents:true}}}});
   if(!v||(v.userId??v.organization?.ownerId)!==userId||!['PENDING','NEEDS_INFO'].includes(v.status)||v._count.documents>=5)return null;
   const created=await tx.verificationDocument.create({data:{verificationId,...info}});
   return {id:created.id,filename:created.filename,mimeType:created.mimeType,sizeBytes:created.sizeBytes,uploadedAt:created.uploadedAt.toISOString()};
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
 }
 async findDocument(verificationId:string,documentId:string):Promise<StoredDocument|null>{
  const document=await prisma.verificationDocument.findFirst({
   where:{id:documentId,verificationId},
   include:{verification:{include:{organization:{select:{ownerId:true}}}}},
  });
  if(!document)return null;
  return {id:document.id,verificationId:document.verificationId,storageName:document.storageName,
   filename:document.filename,mimeType:document.mimeType,sizeBytes:document.sizeBytes,uploadedAt:document.uploadedAt.toISOString(),
   subjectOwnerId:document.verification.userId??document.verification.organization!.ownerId};
 }
}

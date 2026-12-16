import type {RequestHandler} from 'express';
import {z} from 'zod';
import type {ManageVerification} from '../../application/use-cases/ManageVerification.js';
import {submitVerificationSchema} from '../../application/dto/verification.js';
export function verificationController(service:ManageVerification){
 const mine:RequestHandler=async(req,res,next)=>{try{res.json({data:await service.mine(req.authUser!)});}catch(error){next(error);}};
 const submit:RequestHandler=async(req,res,next)=>{try{const data=submitVerificationSchema.parse(req.body);res.status(201).json({data:await service.submit(req.authUser!,data.supportingText)});}catch(error){next(error);}};
 const upload:RequestHandler=async(req,res,next)=>{try{res.status(201).json({data:await service.upload(req.authUser!,req.file)});}catch(error){next(error);}};
 const download:RequestHandler=async(req,res,next)=>{
  try{
   const params=z.object({id:z.uuid(),documentId:z.uuid()}).parse(req.params);
   const doc=await service.download(req.authUser!,params.id,params.documentId);
   res.setHeader('Content-Type',doc.mimeType);
   res.setHeader('Content-Disposition',`attachment; filename="verification-document"`);
   res.setHeader('Cache-Control','no-store');
   res.status(200).end(doc.data);
  }catch(error){next(error);}
 };
 const adminDetails:RequestHandler=async(req,res,next)=>{
  try{const {id}=z.object({id:z.uuid()}).parse(req.params);res.json({data:await service.adminDetails(req.authUser!,id)});}catch(error){next(error);}
 };
 return {mine,submit,upload,download,adminDetails};
}

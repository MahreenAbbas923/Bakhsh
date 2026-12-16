import type {RequestHandler} from 'express';
import {donationIdSchema,foodDetailsSchema} from '../../application/dto/donationDraft.js';
import type {ManageDonationDraft} from '../../application/use-cases/ManageDonationDraft.js';
export function donationDraftController(service:ManageDonationDraft){
 const create:RequestHandler=async(req,res,next)=>{try{const data=foodDetailsSchema.parse(req.body);res.status(201).json({data:await service.create(req.authUser,data)});}catch(error){next(error);}};
 const get:RequestHandler=async(req,res,next)=>{try{const {id}=donationIdSchema.parse(req.params);res.json({data:await service.get(req.authUser,id)});}catch(error){next(error);}};
 const update:RequestHandler=async(req,res,next)=>{try{const {id}=donationIdSchema.parse(req.params);const data=foodDetailsSchema.parse(req.body);res.json({data:await service.update(req.authUser,id,data)});}catch(error){next(error);}};
 const upload:RequestHandler=async(req,res,next)=>{try{const {id}=donationIdSchema.parse(req.params);res.json({data:await service.uploadImage(req.authUser,id,req.file)});}catch(error){next(error);}};
 const image:RequestHandler=async(req,res,next)=>{try{const {id}=donationIdSchema.parse(req.params);const file=await service.downloadImage(req.authUser,id);res.setHeader('Cache-Control','private, no-store');res.setHeader('Content-Type',file.mimeType);res.setHeader('Content-Disposition','inline; filename="food-image"');res.status(200).end(file.data);}catch(error){next(error);}};
 return {create,get,update,upload,image};
}

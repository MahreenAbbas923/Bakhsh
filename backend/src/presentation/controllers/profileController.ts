import type {RequestHandler} from 'express';
import type {ManageProfiles} from '../../application/use-cases/ManageProfiles.js';
import {profileUpdateSchema} from '../../application/dto/profile.js';
export function profileController(service:ManageProfiles){
 const get:RequestHandler=async(req,res,next)=>{try{res.json({data:await service.get(req.authUser!)});}catch(error){next(error);}};
 const update:RequestHandler=async(req,res,next)=>{
  try{res.json({data:await service.update(req.authUser!,profileUpdateSchema.parse(req.body))});}catch(error){next(error);}
 };
 return {get,update};
}

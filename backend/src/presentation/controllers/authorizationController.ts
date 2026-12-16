import type {RequestHandler} from 'express';
import type {AuthorizeResources} from '../../application/use-cases/AuthorizeResources.js';
import {uuidParam,donorUpdateSchema,organizationUpdateSchema,volunteerUpdateSchema,verificationDecisionSchema} from '../../application/dto/authorization.js';
export function authorizationController(service:AuthorizeResources){
 const handler=(fn:(actor:NonNullable<import('express').Request['authUser']>,id:string,body:unknown)=>Promise<unknown>):RequestHandler=>
  async(req,res,next)=>{try{
   const {id}=uuidParam.parse(req.params);
   res.status(200).json({data:await fn(req.authUser!,id,req.body)});
  }catch(error){next(error);}};
 const donorGet=handler((actor,id)=>service.donorProfile(actor,id));
 const donorUpdate=handler((actor,id,body)=>service.updateDonor(actor,id,donorUpdateSchema.parse(body)));
 const ngoGet=handler((actor,id)=>service.organization(actor,id));
 const ngoUpdate=handler((actor,id,body)=>service.updateOrganization(actor,id,organizationUpdateSchema.parse(body)));
 const volunteerGet=handler((actor,id)=>service.volunteer(actor,id));
 const volunteerUpdate=handler((actor,id,body)=>service.updateVolunteer(actor,id,volunteerUpdateSchema.parse(body)));
 const verificationList:RequestHandler=async(req,res,next)=>{try{res.json({data:await service.listVerifications(req.authUser!)});}catch(error){next(error);}};
 const verificationDecision=handler((actor,id,body)=>service.decideVerification(actor,id,verificationDecisionSchema.parse(body)));
 return {donorGet,donorUpdate,ngoGet,ngoUpdate,volunteerGet,volunteerUpdate,verificationList,verificationDecision};
}

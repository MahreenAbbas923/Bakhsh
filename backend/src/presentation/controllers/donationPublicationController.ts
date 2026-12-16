import {z} from 'zod';
import type {RequestHandler} from 'express';
import {donationIdSchema} from '../../application/dto/donationDraft.js';
import type {PublishDonation} from '../../application/use-cases/PublishDonation.js';
export const donationPublicationController=(useCase:PublishDonation)=>{
 const validate:RequestHandler=async(req,res,next)=>{try{
  const {id}=donationIdSchema.parse(req.params);
  res.status(200).json({data:await useCase.validate(req.authUser,id)});
 }catch(error){next(error);}};
 const publish:RequestHandler=async(req,res,next)=>{try{
  const {id}=donationIdSchema.parse(req.params);
  z.strictObject({}).parse(req.body??{});
  res.status(200).json({data:await useCase.publish(req.authUser,id)});
 }catch(error){next(error);}};
 return {validate,publish};
};

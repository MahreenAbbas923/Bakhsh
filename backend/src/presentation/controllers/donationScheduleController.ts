import type {RequestHandler} from 'express';
import {donationIdSchema} from '../../application/dto/donationDraft.js';
import {foodSafetySchema,pickupSchema} from '../../application/dto/donationSchedule.js';
import type {ManageDonationSchedule} from '../../application/use-cases/ManageDonationSchedule.js';
export function donationScheduleController(service:ManageDonationSchedule){
 const safety:RequestHandler=async(req,res,next)=>{try{
  const {id}=donationIdSchema.parse(req.params),data=foodSafetySchema.parse(req.body);
  res.json({data:await service.saveSafety(req.authUser,id,data)});
 }catch(error){next(error);}};
 const pickup:RequestHandler=async(req,res,next)=>{try{
  const {id}=donationIdSchema.parse(req.params),data=pickupSchema.parse(req.body);
  res.json({data:await service.savePickup(req.authUser,id,data)});
 }catch(error){next(error);}};
 return {safety,pickup};
}

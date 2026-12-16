import type {RequestHandler} from 'express';
import {donationIdSchema} from '../../application/dto/donationDraft.js';
import {donationListQuery,cancellationSchema} from '../../application/dto/donationManagement.js';
import type {ManageDonorDonations} from '../../application/use-cases/ManageDonorDonations.js';
export function donationManagementController(useCase:ManageDonorDonations){
 const list:RequestHandler=async(req,res,next)=>{try{res.json({data:await useCase.list(req.authUser,donationListQuery.parse(req.query))});}catch(error){next(error);}};
 const detail:RequestHandler=async(req,res,next)=>{try{const {id}=donationIdSchema.parse(req.params);res.json({data:await useCase.detail(req.authUser,id)});}catch(error){next(error);}};
 const cancel:RequestHandler=async(req,res,next)=>{try{const {id}=donationIdSchema.parse(req.params);const {reason}=cancellationSchema.parse(req.body);res.json({data:await useCase.cancel(req.authUser,id,reason)});}catch(error){next(error);}};
 const passport:RequestHandler=async(req,res,next)=>{try{const {id}=donationIdSchema.parse(req.params);res.json({data:await useCase.passport(req.authUser,id)});}catch(error){next(error);}};
 return {list,detail,cancel,passport};
}

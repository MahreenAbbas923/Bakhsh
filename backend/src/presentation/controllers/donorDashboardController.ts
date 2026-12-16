import type {RequestHandler} from 'express';
import type {GetDonorDashboard} from '../../application/use-cases/GetDonorDashboard.js';
export const donorDashboardController=(useCase:GetDonorDashboard):RequestHandler=>
 async(req,res,next)=>{
  try{res.status(200).json({data:await useCase.execute(req.authUser)});}
  catch(error){next(error);}
 };

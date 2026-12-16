import type { RequestHandler } from 'express';
import { registerUserSchema } from '../../application/dto/user.js';
import type { RegisterUser } from '../../application/use-cases/RegisterUser.js';
export const registerController=(registerUser:RegisterUser):RequestHandler=>async(req,res,next)=>{
  try {const data=registerUserSchema.parse(req.body);const user=await registerUser.execute(data);res.status(201).json({data:user});} catch(err){next(err);}
};
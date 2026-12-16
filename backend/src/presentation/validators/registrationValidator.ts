import type { RequestHandler } from 'express';
import { registerUserSchema } from '../../application/dto/user.js';
export const validateRegistration:RequestHandler=(req,_res,next)=>{
 try{req.body=registerUserSchema.parse(req.body);next();}catch(err){next(err);}
};
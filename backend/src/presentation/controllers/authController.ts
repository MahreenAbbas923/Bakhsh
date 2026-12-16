import type { RequestHandler } from 'express';
import type { RegisterUser } from '../../application/use-cases/RegisterUser.js';
import type { RegisterUserInput } from '../../application/dto/user.js';
export const registerController=(registerUser:RegisterUser):RequestHandler=>async(req,res,next)=>{
 try{const user=await registerUser.execute(req.body as RegisterUserInput);res.status(201).json({data:user});}catch(err){next(err);}
};
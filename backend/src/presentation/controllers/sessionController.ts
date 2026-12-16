import type {RequestHandler} from 'express';
import type {LoginUser} from '../../application/use-cases/LoginUser.js';
import type {LogoutUser} from '../../application/use-cases/LogoutUser.js';
import type {GetCurrentUser} from '../../application/use-cases/GetCurrentUser.js';
import type {RequestPasswordReset} from '../../application/use-cases/RequestPasswordReset.js';
import type {ResetPassword} from '../../application/use-cases/ResetPassword.js';
import type {LoginInput,ForgotPasswordInput,ResetPasswordInput} from '../../application/dto/auth.js';
export interface AuthHandlers {
 login:LoginUser;logout:LogoutUser;current:GetCurrentUser;forgot:RequestPasswordReset;reset:ResetPassword;
}
export const loginController=(service:LoginUser):RequestHandler=>async(req,res,next)=>{
 try{res.status(200).json({data:await service.execute(req.body as LoginInput)});}catch(error){next(error);}
};
export const currentUserController=(service:GetCurrentUser):RequestHandler=>async(req,res,next)=>{
 try{res.status(200).json({data:await service.execute(req.authUser!.id)});}catch(error){next(error);}
};
export const logoutController=(service:LogoutUser):RequestHandler=>async(req,res,next)=>{
 try{await service.execute(req.authUser!.id,req.authUser!.sessionId);res.status(204).end();}catch(error){next(error);}
};
export const forgotController=(service:RequestPasswordReset):RequestHandler=>async(req,res,next)=>{
 try{await service.execute(req.body as ForgotPasswordInput);res.status(200).json({data:{message:'If this email is registered, password reset instructions will be available through the configured delivery mechanism.'}});}catch(error){next(error);}
};
export const resetController=(service:ResetPassword):RequestHandler=>async(req,res,next)=>{
 try{await service.execute(req.body as ResetPasswordInput);res.status(200).json({data:{message:'Password updated. You can sign in with your new password.'}});}catch(error){next(error);}
};

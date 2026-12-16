import type {RequestHandler} from 'express';
import {loginSchema,forgotPasswordSchema,resetPasswordSchema} from '../../application/dto/auth.js';
export const validateLogin:RequestHandler=(req,_res,next)=>{try{req.body=loginSchema.parse(req.body);next();}catch(error){next(error);}};
export const validateForgotPassword:RequestHandler=(req,_res,next)=>{try{req.body=forgotPasswordSchema.parse(req.body);next();}catch(error){next(error);}};
export const validateResetPassword:RequestHandler=(req,_res,next)=>{try{req.body=resetPasswordSchema.parse(req.body);next();}catch(error){next(error);}};

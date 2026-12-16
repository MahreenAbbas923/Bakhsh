import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { MulterError } from 'multer';
import { DomainError } from '../../domain/errors/DomainError.js';
export const notFound:RequestHandler=(req,res)=>{res.status(404).json({error:{code:'NOT_FOUND',message:`Route ${req.path} not found`}});};
export const errorHandler:ErrorRequestHandler=(err:unknown,_req,res,_next)=>{
  if(err instanceof ZodError){res.status(400).json({error:{code:'VALIDATION_ERROR',message:'Invalid request',details:err.issues.map(i=>({path:i.path.join('.'),message:i.message}))}});return;}
  if(err instanceof MulterError){res.status(err.code==='LIMIT_FILE_SIZE'?413:400).json({error:{code:'UPLOAD_ERROR',message:err.code==='LIMIT_FILE_SIZE'?'File exceeds 5 MB limit':'Invalid document upload'}});return;}
  if(err instanceof DomainError){res.status(err.statusCode).json({error:{code:'BUSINESS_RULE_ERROR',message:err.message}});return;}
  console.error('Unhandled request error',err instanceof Error?err.name:'unknown');
  res.status(500).json({error:{code:'INTERNAL_ERROR',message:'An unexpected error occurred'}});
};

import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import type { RoleName } from '../../domain/enums/role.js';
import type { AppEnv } from '../../config/env.js';
export interface AuthenticatedUser {id:string;role:RoleName;}
declare global { namespace Express { interface Request { authUser?: AuthenticatedUser } } }
export const requireAuth = (env:AppEnv):RequestHandler => (req,res,next) => {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) {res.status(401).json({error:{code:'UNAUTHORIZED',message:'Authentication required'}});return;}
  try {
    const payload=jwt.verify(token,env.JWT_SECRET,{algorithms:['HS256']});
    if (typeof payload !== 'object' || typeof payload.sub !== 'string' || !['DONOR','NGO','VOLUNTEER','ADMIN'].includes(String(payload.role))) throw new Error('Bad token');
    req.authUser={id:payload.sub,role:payload.role as RoleName};next();
  } catch {res.status(401).json({error:{code:'UNAUTHORIZED',message:'Invalid or expired token'}});}
};
export const requireRole = (...roles:RoleName[]):RequestHandler => (req,res,next) => {
  if (!req.authUser) {res.status(401).json({error:{code:'UNAUTHORIZED',message:'Authentication required'}});return;}
  if (!roles.includes(req.authUser.role)){res.status(403).json({error:{code:'FORBIDDEN',message:'Insufficient permission'}});return;}
  next();
};
export const requireOwnerOrAdmin = (ownerId:string):RequestHandler => (req,res,next) => {
  if (!req.authUser){res.status(401).json({error:{code:'UNAUTHORIZED',message:'Authentication required'}});return;}
  if (req.authUser.role !== 'ADMIN' && req.authUser.id !== ownerId){res.status(403).json({error:{code:'FORBIDDEN',message:'Resource owner required'}});return;}
  next();
};
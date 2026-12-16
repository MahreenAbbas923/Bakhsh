import type {RequestHandler} from 'express';
import type {RoleName} from '../../domain/enums/role.js';
import type {AuthRepository} from '../../domain/repositories/AuthRepository.js';
import type {TokenIssuer} from '../../application/interfaces/TokenIssuer.js';
import {assertRole,type Actor} from '../../domain/services/authorization.js';
export type AuthenticatedUser=Actor;
declare module 'express-serve-static-core' {interface Request {authUser?:AuthenticatedUser}}
const unauthorized=(res:import('express').Response,message:string)=>res.status(401).json({error:{code:'UNAUTHORIZED',message}});
export const requireAuth=(tokens:TokenIssuer,sessions:AuthRepository):RequestHandler=>async(req,res,next)=>{
 const bearer=req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
 if(!bearer){unauthorized(res,'Authentication required');return;}
 let token;
 try{token=tokens.verify(bearer);}
 catch{unauthorized(res,'Invalid or expired token');return;}
 try{
  const active=await sessions.isSessionActive(token.sub,token.jti);
  if(!active){unauthorized(res,'Invalid or expired session');return;}
  const user=await sessions.findUserById(token.sub);
  // A role change invalidates the old token rather than trusting stale claims.
  if(!user||user.role!==token.role){unauthorized(res,'Invalid or expired session');return;}
  req.authUser={id:user.id,role:user.role,sessionId:token.jti};
  next();
 }catch(error){next(error);}
};
export const requireRole=(...roles:RoleName[]):RequestHandler=>(req,res,next)=>{
 try{assertRole(req.authUser,roles);next();}
 catch{res.status(req.authUser?403:401).json({error:{code:req.authUser?'FORBIDDEN':'UNAUTHORIZED',message:req.authUser?'Insufficient permission':'Authentication required'}});}
};
// Legacy helper kept for compatibility, but never grant ADMIN an implicit ownership bypass.
export const requireOwnerOrAdmin=(ownerId:string):RequestHandler=>(req,res,next)=>{
 if(!req.authUser){unauthorized(res,'Authentication required');return;}
 if(req.authUser.id!==ownerId){res.status(403).json({error:{code:'FORBIDDEN',message:'Resource owner required'}});return;}
 next();
};

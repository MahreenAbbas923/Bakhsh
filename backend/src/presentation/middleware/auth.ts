import type { RequestHandler } from 'express';
import type { RoleName } from '../../domain/enums/role.js';
import type { AuthRepository } from '../../domain/repositories/AuthRepository.js';
import type { TokenIssuer } from '../../application/interfaces/TokenIssuer.js';
export interface AuthenticatedUser { id:string; role:RoleName; sessionId:string; }
declare module 'express-serve-static-core' { interface Request { authUser?: AuthenticatedUser } }
export const requireAuth=(tokens:TokenIssuer,sessions:AuthRepository):RequestHandler=>async(req,res,next)=>{
 const token=req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
 if(!token){res.status(401).json({error:{code:'UNAUTHORIZED',message:'Authentication required'}});return;}
 let payload;
 try{payload=tokens.verify(token);}
 catch{res.status(401).json({error:{code:'UNAUTHORIZED',message:'Invalid or expired token'}});return;}
 try{
  if(!await sessions.isSessionActive(payload.sub,payload.jti)){res.status(401).json({error:{code:'UNAUTHORIZED',message:'Invalid or expired session'}});return;}
  req.authUser={id:payload.sub,role:payload.role,sessionId:payload.jti};next();
 }catch(error){next(error);}
};
export const requireRole=(...roles:RoleName[]):RequestHandler=>(req,res,next)=>{
 if(!req.authUser){res.status(401).json({error:{code:'UNAUTHORIZED',message:'Authentication required'}});return;}
 if(!roles.includes(req.authUser.role)){res.status(403).json({error:{code:'FORBIDDEN',message:'Insufficient permission'}});return;}
 next();
};
export const requireOwnerOrAdmin=(ownerId:string):RequestHandler=>(req,res,next)=>{
 if(!req.authUser){res.status(401).json({error:{code:'UNAUTHORIZED',message:'Authentication required'}});return;}
 if(req.authUser.role!=='ADMIN'&&req.authUser.id!==ownerId){res.status(403).json({error:{code:'FORBIDDEN',message:'Resource owner required'}});return;}
 next();
};
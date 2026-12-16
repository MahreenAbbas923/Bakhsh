import {Router} from 'express';
import {rateLimit} from 'express-rate-limit';
import {healthController} from '../controllers/healthController.js';
import {registerController} from '../controllers/authController.js';
import {validateRegistration} from '../validators/registrationValidator.js';
import {validateLogin,validateForgotPassword,validateResetPassword} from '../validators/authValidator.js';
import {loginController,currentUserController,logoutController,forgotController,resetController,type AuthHandlers} from '../controllers/sessionController.js';
import {authorizationController} from '../controllers/authorizationController.js';
import {requireAuth,requireRole} from '../middleware/auth.js';
import type {RegisterUser} from '../../application/use-cases/RegisterUser.js';
import type {AuthorizeResources} from '../../application/use-cases/AuthorizeResources.js';
import type {AuthRepository} from '../../domain/repositories/AuthRepository.js';
import type {TokenIssuer} from '../../application/interfaces/TokenIssuer.js';
export interface RouteDependencies {registerUser:RegisterUser;auth?:AuthHandlers;sessions?:AuthRepository;tokens?:TokenIssuer;authorization?:AuthorizeResources}
export function createApiRouter(deps?:RouteDependencies){
 const router=Router();
 router.get('/health',healthController);
 const limiter=rateLimit({windowMs:15*60*1000,limit:20,standardHeaders:'draft-7',legacyHeaders:false});
 const resetLimiter=rateLimit({windowMs:15*60*1000,limit:5,standardHeaders:'draft-7',legacyHeaders:false});
 if(deps){
  router.post('/auth/register',limiter,validateRegistration,registerController(deps.registerUser));
  if(deps.tokens&&deps.sessions){
   const auth=requireAuth(deps.tokens,deps.sessions);
   if(deps.auth){
   router.post('/auth/login',limiter,validateLogin,loginController(deps.auth.login));
   router.get('/auth/me',auth,currentUserController(deps.auth.current));
   router.post('/auth/logout',auth,logoutController(deps.auth.logout));
   router.post('/auth/forgot-password',resetLimiter,validateForgotPassword,forgotController(deps.auth.forgot));
   router.post('/auth/reset-password',resetLimiter,validateResetPassword,resetController(deps.auth.reset));
   }
   if(deps.authorization){
    const c=authorizationController(deps.authorization);
    router.get('/donors/:id',auth,requireRole('DONOR'),c.donorGet);
    router.patch('/donors/:id',auth,requireRole('DONOR'),c.donorUpdate);
    router.get('/ngos/:id',auth,requireRole('NGO'),c.ngoGet);
    router.patch('/ngos/:id',auth,requireRole('NGO'),c.ngoUpdate);
    router.get('/volunteers/:id',auth,requireRole('VOLUNTEER'),c.volunteerGet);
    router.patch('/volunteers/:id',auth,requireRole('VOLUNTEER'),c.volunteerUpdate);
    router.get('/admin/verifications',auth,requireRole('ADMIN'),c.verificationList);
    router.post('/admin/verifications/:id/decision',auth,requireRole('ADMIN'),c.verificationDecision);
   }
  }
 }
 return router;
}
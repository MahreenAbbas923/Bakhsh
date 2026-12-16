import {Router} from 'express';
import {rateLimit} from 'express-rate-limit';
import {healthController} from '../controllers/healthController.js';
import {registerController} from '../controllers/authController.js';
import {validateRegistration} from '../validators/registrationValidator.js';
import {validateLogin,validateForgotPassword,validateResetPassword} from '../validators/authValidator.js';
import {loginController,currentUserController,logoutController,forgotController,resetController,type AuthHandlers} from '../controllers/sessionController.js';
import {requireAuth} from '../middleware/auth.js';
import type {RegisterUser} from '../../application/use-cases/RegisterUser.js';
import type {AuthRepository} from '../../domain/repositories/AuthRepository.js';
import type {TokenIssuer} from '../../application/interfaces/TokenIssuer.js';
export interface RouteDependencies {registerUser:RegisterUser;auth?:AuthHandlers;sessions?:AuthRepository;tokens?:TokenIssuer}
export function createApiRouter(deps?:RouteDependencies){
 const router=Router();
 router.get('/health',healthController);
 const limiter=rateLimit({windowMs:15*60*1000,limit:20,standardHeaders:'draft-7',legacyHeaders:false});
 const resetLimiter=rateLimit({windowMs:15*60*1000,limit:5,standardHeaders:'draft-7',legacyHeaders:false});
 if(deps){
  router.post('/auth/register',limiter,validateRegistration,registerController(deps.registerUser));
  if(deps.auth && deps.tokens && deps.sessions){
   router.post('/auth/login',limiter,validateLogin,loginController(deps.auth.login));
   router.get('/auth/me',requireAuth(deps.tokens,deps.sessions),currentUserController(deps.auth.current));
   router.post('/auth/logout',requireAuth(deps.tokens,deps.sessions),logoutController(deps.auth.logout));
   router.post('/auth/forgot-password',resetLimiter,validateForgotPassword,forgotController(deps.auth.forgot));
   router.post('/auth/reset-password',resetLimiter,validateResetPassword,resetController(deps.auth.reset));
  }
 }
 return router;
}
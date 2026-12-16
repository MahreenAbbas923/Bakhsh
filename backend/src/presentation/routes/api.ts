import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { healthController } from '../controllers/healthController.js';
import { registerController } from '../controllers/authController.js';
import { validateRegistration } from '../validators/registrationValidator.js';
import type { RegisterUser } from '../../application/use-cases/RegisterUser.js';
export function createApiRouter(deps?:{registerUser:RegisterUser}){
 const router=Router();
 router.get('/health',healthController);
 const authLimiter=rateLimit({windowMs:15*60*1000,limit:20,standardHeaders:'draft-7',legacyHeaders:false});
 if(deps)router.post('/auth/register',authLimiter,validateRegistration,registerController(deps.registerUser));
 return router;
}
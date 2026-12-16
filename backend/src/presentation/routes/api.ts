import {Router} from 'express';
import {donationManagementController} from '../controllers/donationManagementController.js';
import type {ManageDonorDonations} from '../../application/use-cases/ManageDonorDonations.js';
import {donationPublicationController} from '../controllers/donationPublicationController.js';
import type {PublishDonation} from '../../application/use-cases/PublishDonation.js';
import {donationDraftController} from '../controllers/donationDraftController.js';
import {donationScheduleController} from '../controllers/donationScheduleController.js';
import type {ManageDonationSchedule} from '../../application/use-cases/ManageDonationSchedule.js';
import type {ManageDonationDraft} from '../../application/use-cases/ManageDonationDraft.js';
import {donorDashboardController} from '../controllers/donorDashboardController.js';
import type {GetDonorDashboard} from '../../application/use-cases/GetDonorDashboard.js';
import multer from 'multer';
import {profileController} from '../controllers/profileController.js';
import {verificationController} from '../controllers/verificationController.js';
import type {ManageProfiles} from '../../application/use-cases/ManageProfiles.js';
import type {ManageVerification} from '../../application/use-cases/ManageVerification.js';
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
export interface RouteDependencies {registerUser:RegisterUser;auth?:AuthHandlers;sessions?:AuthRepository;tokens?:TokenIssuer;authorization?:AuthorizeResources;profiles?:ManageProfiles;verification?:ManageVerification;donorDashboard?:GetDonorDashboard;donationDrafts?:ManageDonationDraft;donationSchedule?:ManageDonationSchedule;donationPublication?:PublishDonation;donationManagement?:ManageDonorDonations}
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
   if(deps.profiles){
    const c=profileController(deps.profiles);
    router.get('/profiles/me',auth,c.get);
    router.patch('/profiles/me',auth,c.update);
   }
   if(deps.verification){
    const v=verificationController(deps.verification);
    const documentUpload=multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024,files:1,fields:0,parts:1}});
    router.get('/verifications/me',auth,requireRole('DONOR','NGO','VOLUNTEER'),v.mine);
    router.post('/verifications/me',auth,requireRole('DONOR','NGO','VOLUNTEER'),v.submit);
    router.post('/verifications/me/documents',auth,requireRole('DONOR','NGO','VOLUNTEER'),documentUpload.single('document'),v.upload);
    router.get('/verifications/:id/documents/:documentId',auth,v.download);
    router.get('/admin/verifications/:id',auth,requireRole('ADMIN'),v.adminDetails);
   }
   if(deps.donationManagement){
    const management=donationManagementController(deps.donationManagement);
    router.get('/donations/mine',auth,requireRole('DONOR'),management.list);
    router.get('/donations/:id/details',auth,requireRole('DONOR'),management.detail);
    router.post('/donations/:id/cancel',auth,requireRole('DONOR'),management.cancel);
    router.get('/donations/:id/passport',auth,requireRole('DONOR'),management.passport);
   }
   if(deps.donationDrafts){
    const c=donationDraftController(deps.donationDrafts);
    const imageUpload=multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024,files:1,fields:0,parts:1}});
    router.post('/donations/drafts',auth,requireRole('DONOR'),c.create);
    router.get('/donations/:id',auth,requireRole('DONOR'),c.get);
    router.patch('/donations/:id/food-details',auth,requireRole('DONOR'),c.update);
    router.post('/donations/:id/image',auth,requireRole('DONOR'),imageUpload.single('image'),c.upload);
    router.get('/donations/:id/image',auth,requireRole('DONOR'),c.image);
   }
   if(deps.donationSchedule){
    const schedule=donationScheduleController(deps.donationSchedule);
    router.patch('/donations/:id/food-safety',auth,requireRole('DONOR'),schedule.safety);
    router.patch('/donations/:id/pickup',auth,requireRole('DONOR'),schedule.pickup);
   }
   if(deps.donationPublication){
    const publication=donationPublicationController(deps.donationPublication);
    router.get('/donations/:id/publication-check',auth,requireRole('DONOR'),publication.validate);
    router.post('/donations/:id/publish',auth,requireRole('DONOR'),publication.publish);
   }
   if(deps.donorDashboard){
    router.get('/donors/dashboard',auth,requireRole('DONOR'),donorDashboardController(deps.donorDashboard));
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
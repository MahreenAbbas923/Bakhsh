import {loadEnv} from './config/env.js';
import {PrismaDonationManagementRepository} from './infrastructure/database/repositories/PrismaDonationManagementRepository.js';
import {ManageDonorDonations} from './application/use-cases/ManageDonorDonations.js';
import {createApp} from './app.js';
import {PrismaUserRepository} from './infrastructure/database/repositories/PrismaUserRepository.js';
import {PrismaAuthRepository} from './infrastructure/database/repositories/PrismaAuthRepository.js';
import {PrismaAuthorizationRepository} from './infrastructure/database/repositories/PrismaAuthorizationRepository.js';
import {PrismaProfileRepository} from './infrastructure/database/repositories/PrismaProfileRepository.js';
import {PrismaDonorDashboardRepository} from './infrastructure/database/repositories/PrismaDonorDashboardRepository.js';
import {PrismaDonationPublicationRepository} from './infrastructure/database/repositories/PrismaDonationPublicationRepository.js';
import {PublishDonation} from './application/use-cases/PublishDonation.js';
import {PrismaDonationDraftRepository} from './infrastructure/database/repositories/PrismaDonationDraftRepository.js';
import {LocalDonationImageStorage} from './infrastructure/files/LocalDonationImageStorage.js';
import {ManageDonationDraft} from './application/use-cases/ManageDonationDraft.js';
import {ManageDonationSchedule} from './application/use-cases/ManageDonationSchedule.js';
import {GetDonorDashboard} from './application/use-cases/GetDonorDashboard.js';
import {PrismaVerificationRepository} from './infrastructure/database/repositories/PrismaVerificationRepository.js';
import {LocalVerificationStorage} from './infrastructure/files/LocalVerificationStorage.js';
import {ManageProfiles} from './application/use-cases/ManageProfiles.js';
import {ManageVerification} from './application/use-cases/ManageVerification.js';
import {RegisterUser} from './application/use-cases/RegisterUser.js';
import {LoginUser} from './application/use-cases/LoginUser.js';
import {LogoutUser} from './application/use-cases/LogoutUser.js';
import {GetCurrentUser} from './application/use-cases/GetCurrentUser.js';
import {RequestPasswordReset} from './application/use-cases/RequestPasswordReset.js';
import {ResetPassword} from './application/use-cases/ResetPassword.js';
import {AuthorizeResources} from './application/use-cases/AuthorizeResources.js';
import {JwtTokenIssuer} from './infrastructure/auth/JwtTokenIssuer.js';
import {DevResetLinkSink,DisabledResetLinkSink} from './infrastructure/auth/DevResetLinkSink.js';
import {prisma} from './infrastructure/database/prisma/client.js';
const env=loadEnv();
const users=new PrismaUserRepository(),sessions=new PrismaAuthRepository();
const tokens=new JwtTokenIssuer(env.JWT_SECRET,env.JWT_EXPIRES_IN);
const sink=env.NODE_ENV==='development'?new DevResetLinkSink(env.FRONTEND_URL):new DisabledResetLinkSink();
const app=createApp(env,{
 registerUser:new RegisterUser(users),sessions,tokens,
 authorization:new AuthorizeResources(new PrismaAuthorizationRepository()),
 donorDashboard:new GetDonorDashboard(new PrismaDonorDashboardRepository()),
 donationDrafts:new ManageDonationDraft(new PrismaDonationDraftRepository(),new LocalDonationImageStorage()),
 donationSchedule:new ManageDonationSchedule(new PrismaDonationDraftRepository()),
 donationPublication:new PublishDonation(new PrismaDonationPublicationRepository()),
 donationManagement:new ManageDonorDonations(new PrismaDonationManagementRepository()),
 profiles:new ManageProfiles(new PrismaProfileRepository()),
 verification:new ManageVerification(new PrismaVerificationRepository(),new LocalVerificationStorage()),
 auth:{
  login:new LoginUser(users,sessions,tokens),
  logout:new LogoutUser(sessions),
  current:new GetCurrentUser(sessions),
  forgot:new RequestPasswordReset(users,sessions,sink),
  reset:new ResetPassword(sessions),
 },
});
const server=app.listen(env.PORT,()=>console.log(`Bakhsh API listening on http://localhost:${env.PORT}`));
const stop=()=>server.close(()=>{void prisma.$disconnect().finally(()=>process.exit(0));});
process.on('SIGINT',stop);process.on('SIGTERM',stop);

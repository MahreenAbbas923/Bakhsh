import {Routes,Route} from 'react-router-dom';
import {SiteLayout} from './layouts/SiteLayout';
import {ProtectedRoute} from './ProtectedRoute';
import {RoleProtectedRoute} from './RoleProtectedRoute';
import {RoleWorkspace} from '../features/authentication/RoleWorkspace';
import {LandingPage} from '../features/home/LandingPage';
import {NotFoundPage} from '../features/home/NotFoundPage';
import {RegistrationPage} from '../features/authentication/RegistrationPage';
import {LoginPage} from '../features/authentication/LoginPage';
import {ForgotPasswordPage} from '../features/authentication/ForgotPasswordPage';
import {ResetPasswordPage} from '../features/authentication/ResetPasswordPage';
import {AccountPage} from '../features/authentication/AccountPage';
import {DonorProfilePage} from '../features/profiles/DonorProfilePage';
import {DonorDashboardPage} from '../features/donor/DonorDashboardPage';
import {DonorDonationsPage} from '../features/donor/DonorDonationsPage';
import {DonorDonationDetailPage} from '../features/donor/DonorDonationDetailPage';
import {DonationWizardPage} from '../features/donor/DonationWizardPage';
import {NgoProfilePage} from '../features/profiles/NgoProfilePage';
import {VolunteerProfilePage} from '../features/profiles/VolunteerProfilePage';
import {AdminProfilePage} from '../features/profiles/AdminProfilePage';
import {VerificationSubmissionPage} from '../features/verification/VerificationSubmissionPage';
import {VerificationStatusPage} from '../features/verification/VerificationStatusPage';
import {AdminVerificationPage} from '../features/verification/AdminVerificationPage';
import {AdminVerificationReviewPage} from '../features/verification/AdminVerificationReviewPage';
export function AppRouter(){
 return <Routes><Route element={<SiteLayout/>}>
  <Route path="/" element={<LandingPage/>}/>
  <Route path="/register" element={<RegistrationPage/>}/>
  <Route path="/login" element={<LoginPage/>}/>
  <Route path="/forgot-password" element={<ForgotPasswordPage/>}/>
  <Route path="/reset-password" element={<ResetPasswordPage/>}/>
  <Route element={<ProtectedRoute/>}><Route path="/account" element={<AccountPage/>}/></Route>
  <Route element={<RoleProtectedRoute allowed={['DONOR']}/>}>
   <Route path="/workspace/donor" element={<DonorDashboardPage/>}/><Route path="/donations" element={<DonorDonationsPage/>}/><Route path="/donations/:id/details" element={<DonorDonationDetailPage/>}/><Route path="/donations/new" element={<DonationWizardPage/>}/><Route path="/donations/:id/edit" element={<DonationWizardPage/>}/><Route path="/profile/donor" element={<DonorProfilePage/>}/>
  </Route>
  <Route element={<RoleProtectedRoute allowed={['NGO']}/>}>
   <Route path="/workspace/ngo" element={<RoleWorkspace/>}/><Route path="/profile/ngo" element={<NgoProfilePage/>}/>
  </Route>
  <Route element={<RoleProtectedRoute allowed={['VOLUNTEER']}/>}>
   <Route path="/workspace/volunteer" element={<RoleWorkspace/>}/><Route path="/profile/volunteer" element={<VolunteerProfilePage/>}/>
  </Route>
  <Route element={<RoleProtectedRoute allowed={['ADMIN']}/>}>
   <Route path="/workspace/admin" element={<RoleWorkspace/>}/><Route path="/profile/admin" element={<AdminProfilePage/>}/>
   <Route path="/admin/verifications" element={<AdminVerificationPage/>}/>
   <Route path="/admin/verifications/:id" element={<AdminVerificationReviewPage/>}/>
  </Route>
  <Route element={<RoleProtectedRoute allowed={['DONOR','NGO','VOLUNTEER']}/>}>
   <Route path="/verification/submit" element={<VerificationSubmissionPage/>}/>
   <Route path="/verification/status" element={<VerificationStatusPage/>}/>
  </Route>
  <Route path="*" element={<NotFoundPage/>}/>
 </Route></Routes>;
}

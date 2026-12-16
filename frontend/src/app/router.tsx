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
export function AppRouter(){
 return <Routes><Route element={<SiteLayout/>}>
  <Route path="/" element={<LandingPage/>}/>
  <Route path="/register" element={<RegistrationPage/>}/>
  <Route path="/login" element={<LoginPage/>}/>
  <Route path="/forgot-password" element={<ForgotPasswordPage/>}/>
  <Route path="/reset-password" element={<ResetPasswordPage/>}/>
  <Route element={<ProtectedRoute/>}><Route path="/account" element={<AccountPage/>}/></Route>
  <Route element={<RoleProtectedRoute allowed={['DONOR']}/>}><Route path="/workspace/donor" element={<RoleWorkspace/>}/></Route>
  <Route element={<RoleProtectedRoute allowed={['NGO']}/>}><Route path="/workspace/ngo" element={<RoleWorkspace/>}/></Route>
  <Route element={<RoleProtectedRoute allowed={['VOLUNTEER']}/>}><Route path="/workspace/volunteer" element={<RoleWorkspace/>}/></Route>
  <Route element={<RoleProtectedRoute allowed={['ADMIN']}/>}><Route path="/workspace/admin" element={<RoleWorkspace/>}/></Route>
  <Route path="*" element={<NotFoundPage/>}/>
 </Route></Routes>;
}

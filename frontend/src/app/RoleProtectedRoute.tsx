import {Navigate,Outlet} from 'react-router-dom';
import {useAuth} from '../context/AuthContext';
import type {AuthUser} from '../services/api/auth';
export function RoleProtectedRoute({allowed}:{allowed:readonly AuthUser['role'][]}){
 const {user,loading}=useAuth();
 if(loading)return <div className="auth-loading" role="status">Checking permissions…</div>;
 if(!user)return <Navigate to="/login" replace/>;
 if(!allowed.includes(user.role))return <Navigate to="/account" replace/>;
 return <Outlet/>;
}

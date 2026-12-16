import {useState} from 'react';
import {Link,Outlet,useNavigate} from 'react-router-dom';
import {useAuth} from '../../context/AuthContext';
const workspaces={DONOR:'/workspace/donor',NGO:'/workspace/ngo',VOLUNTEER:'/workspace/volunteer',ADMIN:'/workspace/admin'} as const;
const profiles={DONOR:'/profile/donor',NGO:'/profile/ngo',VOLUNTEER:'/profile/volunteer',ADMIN:'/profile/admin'} as const;
export function SiteLayout(){
 const {user,loading,logout}=useAuth(),navigate=useNavigate(),[busy,setBusy]=useState(false);
 const signOut=async()=>{setBusy(true);try{await logout();}catch{/* Clear local state even if the network fails. */}finally{setBusy(false);navigate('/login',{replace:true});}};
 return <div className="site-shell"><header className="header">
  <Link to="/" className="brand"><span className="brand-symbol">✳</span> bakhsh<span className="brand-dot">.</span></Link>
  <span className="header-note">From surplus to sustenance</span>
  <nav aria-label="Primary"><Link to="/">Home</Link>{!loading&&(user?<><Link to={workspaces[user.role]}>My workspace</Link><Link to={profiles[user.role]}>My profile</Link>{user.role==='ADMIN'?<Link to="/admin/verifications">Reviews</Link>:<Link to="/verification/status">Verification</Link>}<button type="button" className="nav-action" onClick={signOut} disabled={busy}>{busy?'Signing out…':'Logout'}</button></>:<><Link to="/login">Login</Link><Link to="/register">Join Bakhsh</Link></>)}</nav>
 </header><main><Outlet/></main><footer className="footer"><div className="brand">✳ bakhsh<span className="brand-dot">.</span></div><p>Good food belongs on a plate, not in a landfill.</p><small>© {new Date().getFullYear()} Bakhsh. Building the foundation for a kinder food system.</small></footer></div>;
}

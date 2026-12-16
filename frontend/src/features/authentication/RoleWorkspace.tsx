import {Link} from 'react-router-dom';
import {useAuth} from '../../context/AuthContext';
const profileLinks={DONOR:'/profile/donor',NGO:'/profile/ngo',VOLUNTEER:'/profile/volunteer',ADMIN:'/profile/admin'} as const;
export function RoleWorkspace(){
 const {user}=useAuth();
 if(!user)return null;
 return <section className="registration-page"><div className="registration-panel"><div className="eyebrow">YOUR SPACE</div><h1>{user.role} <span>workspace.</span></h1><p>Access your private profile and verification tools using the links below.</p>
 <p><Link className="btn primary" to={profileLinks[user.role]}>Manage my profile →</Link></p>
 {user.role==='ADMIN'?<p><Link to="/admin/verifications">Review verification submissions →</Link></p>:<p><Link to="/verification/submit">Submit verification →</Link> · <Link to="/verification/status">Check status →</Link></p>}
 <p className="reg-hint">Donation management and rescue assignments are future modules; only the donor overview is available in this phase.</p></div></section>;
}

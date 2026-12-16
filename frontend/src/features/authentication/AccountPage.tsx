import {Link} from 'react-router-dom';
import {useAuth} from '../../context/AuthContext';
const profileLinks={DONOR:'/profile/donor',NGO:'/profile/ngo',VOLUNTEER:'/profile/volunteer',ADMIN:'/profile/admin'} as const;
export function AccountPage(){
 const {user}=useAuth();if(!user)return null;
 return <section className="registration-page"><div className="registration-panel auth-panel"><div className="eyebrow">YOUR ACCOUNT</div><h1>Hello, <span>{user.fullName}.</span></h1><p>You're securely signed in to Bakhsh.</p><div className="reg-summary"><h2>Account</h2><p><strong>Name:</strong> {user.fullName}</p><p><strong>Email:</strong> {user.email}</p><p><strong>Phone:</strong> {user.phone}</p><p><strong>Account type:</strong> {user.role}</p></div><p><Link to={profileLinks[user.role]} className="btn primary">Manage your profile →</Link></p></div></section>;
}

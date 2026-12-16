import {useAuth} from '../../context/AuthContext';
export function AccountPage(){
 const {user}=useAuth();if(!user)return null;
 return <section className="registration-page"><div className="registration-panel auth-panel"><div className="eyebrow">YOUR ACCOUNT</div><h1>Hello, <span>{user.fullName}.</span></h1><p>You're securely signed in to Bakhsh.</p><div className="reg-summary"><h2>Profile</h2><p><strong>Name:</strong> {user.fullName}</p><p><strong>Email:</strong> {user.email}</p><p><strong>Phone:</strong> {user.phone}</p><p><strong>Account type:</strong> {user.role}</p></div><p className="reg-hint">Donation and volunteer dashboards belong to future phases.</p></div></section>;
}

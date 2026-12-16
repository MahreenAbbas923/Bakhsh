import {useAuth} from '../../context/AuthContext';
export function RoleWorkspace(){
 const {user}=useAuth();
 return <section className="registration-page"><div className="registration-panel"><div className="eyebrow">YOUR SPACE</div><h1>{user?.role} <span>workspace.</span></h1><p>Only authenticated users with this role may view this page. Your private records are always authorized independently by the backend.</p><p className="reg-hint">Donation, NGO administration and rescue workflows will be added in their respective modules.</p></div></section>;
}

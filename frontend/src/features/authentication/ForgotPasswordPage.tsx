import {useState,type FormEvent} from 'react';
import {Link} from 'react-router-dom';
import {forgotPassword} from '../../services/api/auth';
export function ForgotPasswordPage(){
 const [email,setEmail]=useState(''),[busy,setBusy]=useState(false),[done,setDone]=useState(false),[error,setError]=useState('');
 const submit=async(e:FormEvent)=>{e.preventDefault();setBusy(true);setError('');
  try{await forgotPassword(email.trim().toLowerCase());setDone(true);}catch{setError('Unable to process your request. Please try again.');}finally{setBusy(false);}
 };
 return <section className="registration-page"><div className="registration-panel auth-panel"><div className="eyebrow">ACCOUNT RECOVERY</div><h1>Forgot your <span>password?</span></h1>
 {done?<><p role="status">If that email is registered, reset instructions are available through the configured delivery mechanism.</p><p className="reg-hint">Local development: read the gitignored backend/.local/password-reset-link.json file. Production email delivery is not configured.</p><Link to="/login" className="btn primary">Back to login →</Link></>:<><p>Enter the email you used to register.</p>{error&&<div className="reg-error" role="alert">{error}</div>}<form onSubmit={submit}><label className="reg-field">Email address<input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><button className="btn primary reg-action" disabled={busy}>{busy?'Submitting…':'Request password reset →'}</button></form></>}
 </div></section>;
}

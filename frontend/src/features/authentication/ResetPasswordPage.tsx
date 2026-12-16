import {useState,type FormEvent} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {resetPassword} from '../../services/api/auth';
import {ApiError} from '../../services/api/client';
export function ResetPasswordPage(){
 const [query]=useSearchParams(),token=query.get('token')??'';
 const [password,setPassword]=useState(''),[confirmPassword,setConfirmPassword]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[done,setDone]=useState(false);
 const submit=async(e:FormEvent)=>{e.preventDefault();setError('');
  if(password!==confirmPassword){setError('Passwords do not match.');return;}
  if(password.length<12||password.length>128||!/[a-z]/.test(password)||!/[A-Z]/.test(password)||!/[0-9]/.test(password)||!/[^a-zA-Z0-9]/.test(password)){setError('Use 12–128 characters with upper/lowercase letters, a number and a symbol.');return;}
  setBusy(true);try{await resetPassword(token,password,confirmPassword);setDone(true);}catch(err){setError(err instanceof ApiError?err.message:'Could not reset password.');}finally{setBusy(false);}
 };
 return <section className="registration-page"><div className="registration-panel auth-panel"><div className="eyebrow">ACCOUNT RECOVERY</div><h1>Set a new <span>password.</span></h1>
 {done?<><p role="status">Your password was updated. Any active sessions have been revoked.</p><Link className="btn primary" to="/login">Sign in →</Link></>:!token?<><p>Missing reset token. Please request a new password reset.</p><Link to="/forgot-password">Request reset</Link></>:<><p>Choose a strong password. Your reset link expires after 15 minutes and can be used only once.</p>{error&&<div className="reg-error" role="alert">{error}</div>}<form onSubmit={submit}><div className="auth-fields"><label className="reg-field">New password<input required autoComplete="new-password" type="password" value={password} onChange={e=>setPassword(e.target.value)}/></label><label className="reg-field">Confirm new password<input required autoComplete="new-password" type="password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)}/></label></div><button disabled={busy} className="btn primary reg-action">{busy?'Updating…':'Reset password →'}</button></form></>}
 </div></section>;
}

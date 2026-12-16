import {useState,type FormEvent} from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {ApiError} from '../../services/api/client';
import {useAuth} from '../../context/AuthContext';
export function LoginPage(){
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const {login,user}=useAuth(),navigate=useNavigate(),location=useLocation();
 const destination=typeof location.state?.from==='string'&&location.state.from.startsWith('/')&&!location.state.from.startsWith('//')?location.state.from:'/account';
 const submit=async(e:FormEvent)=>{e.preventDefault();setError('');setBusy(true);
  try{await login(email,password);navigate(destination,{replace:true});}
  catch(err){setError(err instanceof ApiError?err.message:'Could not connect to the server.');}
  finally{setBusy(false);}
 };
 if(user)return <section className="registration-page"><div className="registration-panel"><h1>You are signed in.</h1><Link className="btn primary" to="/account">My account →</Link></div></section>;
 return <section className="registration-page"><div className="registration-panel auth-panel"><div className="eyebrow">WELCOME BACK</div><h1>Sign in to <span>Bakhsh.</span></h1><p>Continue making a difference in your community.</p>
  {error&&<div className="reg-error" role="alert">{error}</div>}
  <form onSubmit={submit}><div className="auth-fields"><label className="reg-field">Email address<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
  <label className="reg-field">Password<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label></div>
  <div className="auth-helper"><Link to="/forgot-password">Forgot your password?</Link></div>
  <button className="btn primary reg-action" type="submit" disabled={busy}>{busy?'Signing in…':'Sign in →'}</button></form>
  <p className="auth-bottom">New here? <Link to="/register">Create an account</Link></p>
 </div></section>;
}

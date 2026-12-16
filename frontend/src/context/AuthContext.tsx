import {createContext,useCallback,useContext,useEffect,useMemo,useState,type ReactNode} from 'react';
import {configureAuthorization,onUnauthorized} from '../services/api/client';
import {currentUser,loginAccount,logoutAccount,type AuthUser} from '../services/api/auth';
const STORAGE_KEY='bakhsh-session';
interface StoredSession {token:string;expiresAt:string}
interface AuthContextValue {user:AuthUser|null;loading:boolean;login:(email:string,password:string)=>Promise<void>;logout:()=>Promise<void>}
const AuthContext=createContext<AuthContextValue|null>(null);
function loadStored():StoredSession|null{
 try{
  const raw=sessionStorage.getItem(STORAGE_KEY);
  if(!raw)return null;
  const session=JSON.parse(raw) as StoredSession;
  if(typeof session.token!=='string'||typeof session.expiresAt!=='string'||Date.parse(session.expiresAt)<=Date.now())throw new Error('Expired');
  return session;
 }catch{sessionStorage.removeItem(STORAGE_KEY);return null;}
}
export function AuthProvider({children}:{children:ReactNode}){
 const [user,setUser]=useState<AuthUser|null>(null);
 const [loading,setLoading]=useState(true);
 const [expiry,setExpiry]=useState<string|null>(null);
 const clear=useCallback(()=>{
  configureAuthorization(null);sessionStorage.removeItem(STORAGE_KEY);setUser(null);setExpiry(null);
 },[]);
 useEffect(()=>{
  let mounted=true;
  onUnauthorized(clear);
  const stored=loadStored();
  if(stored){
   configureAuthorization(stored.token);setExpiry(stored.expiresAt);
   currentUser().then(response=>{if(mounted)setUser(response.data);}).catch(()=>{if(mounted)clear();}).finally(()=>{if(mounted)setLoading(false);});
  }else{configureAuthorization(null);setLoading(false);}
  return()=>{mounted=false;onUnauthorized(null);};
 },[clear]);
 useEffect(()=>{
  if(!expiry)return;
  const check=()=>{if(Date.parse(expiry)<=Date.now())clear();};
  const timer=window.setInterval(check,15_000);
  return()=>window.clearInterval(timer);
 },[expiry,clear]);
 const login=useCallback(async(email:string,password:string)=>{
  const result=await loginAccount(email.trim().toLowerCase(),password);
  const session={token:result.data.accessToken,expiresAt:result.data.expiresAt};
  configureAuthorization(session.token);sessionStorage.setItem(STORAGE_KEY,JSON.stringify(session));
  setUser(result.data.user);setExpiry(session.expiresAt);setLoading(false);
 },[]);
 const logout=useCallback(async()=>{
  try{await logoutAccount();}finally{clear();}
 },[clear]);
 const value=useMemo(()=>({user,loading,login,logout}),[user,loading,login,logout]);
 return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth(){const value=useContext(AuthContext);if(!value)throw new Error('AuthProvider required');return value;}

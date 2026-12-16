import {useEffect,useState,type FormEvent} from 'react';
import {Link} from 'react-router-dom';
import {ApiError} from '../../services/api/client';
import {getMyProfile,updateMyProfile,type Profile,type Role,type ProfileUpdate} from '../../services/api/profiles';
import {phonePattern} from '../authentication/registrationTypes';
export function ProfileForm({role}:{role:Role}){
 const [profile,setProfile]=useState<Profile|null>(null),[draft,setDraft]=useState<Profile|null>(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[success,setSuccess]=useState('');
 useEffect(()=>{let alive=true;getMyProfile().then(r=>{if(alive){setProfile(r.data);setDraft(r.data);}}).catch(e=>{if(alive)setError(e instanceof ApiError?e.message:'Could not load your profile');}).finally(()=>{if(alive)setLoading(false);});return()=>{alive=false;};},[]);
 const userField=(key:'fullName'|'phone'|'address'|'city',value:string)=>setDraft(old=>old?{...old,user:{...old.user,[key]:value}}:old);
 const orgField=(key:'name'|'contactPerson'|'contactPhone'|'address'|'city'|'registrationNumber',value:string)=>setDraft(old=>old&&old.organization?{...old,organization:{...old.organization,[key]:value}}:old);
 const volunteerField=(key:'availability'|'vehicleType',value:boolean|string)=>setDraft(old=>old&&old.volunteer?{...old,volunteer:{...old.volunteer,[key]:value}}:old);
 const save=async(e:FormEvent)=>{e.preventDefault();if(!draft)return;setError('');setSuccess('');
  if(draft.user.fullName.trim().length<2||!phonePattern.test(draft.user.phone)){setError('Please enter your name and international-format phone number.');return;}
  const changes:ProfileUpdate={fullName:draft.user.fullName.trim(),phone:draft.user.phone,address:draft.user.address?.trim()||null,city:draft.user.city?.trim()||null};
  if(draft.organization)changes.organization={name:draft.organization.name,contactPerson:draft.organization.contactPerson,contactPhone:draft.organization.contactPhone,city:draft.organization.city,...(draft.organization.address?.trim()?{address:draft.organization.address.trim()}:{}),registrationNumber:draft.organization.registrationNumber||null};
  if(draft.volunteer)changes.volunteer={availability:draft.volunteer.availability,vehicleType:draft.volunteer.vehicleType||null};
  setBusy(true);try{const result=await updateMyProfile(changes);setProfile(result.data);setDraft(result.data);setSuccess('Profile updated successfully.');}
  catch(err){setError(err instanceof ApiError?err.message:'Unable to save changes.');}finally{setBusy(false);}
 };
 const input=(label:string,value:string,change:(value:string)=>void,opts:{type?:string;required?:boolean;disabled?:boolean}={})=><label className="reg-field" key={label}>{label}<input type={opts.type??'text'} required={opts.required} disabled={opts.disabled} value={value} onChange={e=>change(e.target.value)}/></label>;
 if(loading)return <div className="auth-loading" role="status">Loading your profile…</div>;
 if(!draft||!profile)return <section className="registration-page"><div className="registration-panel"><div role="alert" className="reg-error">{error||'Profile unavailable.'}</div></div></section>;
 if(draft.user.role!==role)return <section className="registration-page"><div className="registration-panel"><p role="alert">This profile does not match your account role.</p></div></section>;
 return <section className="registration-page"><div className="registration-panel"><div className="eyebrow">{role} PROFILE</div><h1>Your <span>profile.</span></h1><p>Only the fields shown below can be edited. Your account role, email and verification status are protected.</p>
 {error&&<div className="reg-error" role="alert">{error}</div>}{success&&<p role="status" className="profile-success">{success}</p>}
 <form onSubmit={save}><h2>Account details</h2><div className="registration-grid">
 {input('Full name',draft.user.fullName,v=>userField('fullName',v),{required:true})}
 {input('Email (read only)',draft.user.email,()=>{},{disabled:true})}
 {input('Phone',draft.user.phone,v=>userField('phone',v),{type:'tel',required:true})}
 {input('Account role',draft.user.role,()=>{},{disabled:true})}
 {input('Address',draft.user.address??'',v=>userField('address',v))}
 {input('City',draft.user.city??'',v=>userField('city',v))}
 </div>
 {role==='DONOR'&&<p><strong>Donor type:</strong> {draft.donorType==='ORGANIZATION'?'Organization / business':'Individual / household'}</p>}
 {draft.organization&&<><h2>Organization information</h2><div className="registration-grid">
 {input('Organization name',draft.organization.name,v=>orgField('name',v),{required:true})}
 {input('Organization type',draft.organization.type,()=>{},{disabled:true})}
 {input('Contact person',draft.organization.contactPerson,v=>orgField('contactPerson',v),{required:true})}
 {input('Organization phone',draft.organization.contactPhone,v=>orgField('contactPhone',v),{type:'tel',required:true})}
 {input('Organization address',draft.organization.address??'',v=>orgField('address',v))}
 {input('Organization city',draft.organization.city,v=>orgField('city',v),{required:true})}
 {input('Registration number',draft.organization.registrationNumber??'',v=>orgField('registrationNumber',v))}
 {input('Receiving capacity (kg, read only)',draft.organization.capacityKg??'Not configured',()=>{},{disabled:true})}
 </div></>}
 {draft.volunteer&&<><h2>Volunteer information</h2><div className="registration-grid">
 <label className="reg-field">Availability<select value={draft.volunteer.availability?'yes':'no'} onChange={e=>volunteerField('availability',e.target.value==='yes')}><option value="no">Unavailable</option><option value="yes">Available</option></select></label>
 {input('Vehicle type (optional)',draft.volunteer.vehicleType??'',v=>volunteerField('vehicleType',v))}
 </div></>}
 <button className="btn primary reg-action" type="submit" disabled={busy}>{busy?'Saving…':'Save profile →'}</button>
 </form>{role!=='ADMIN'&&<p className="auth-bottom"><Link to="/verification/status">View verification status</Link> · <Link to="/verification/submit">Submit verification</Link></p>}
 </div></section>;
}

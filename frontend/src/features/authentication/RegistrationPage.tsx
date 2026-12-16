import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ApiError, registerAccount } from '../../services/api/registration';
import { validateCommon,validateOrganization,type RegistrationInput,type OrganizationInput,type PublicRole } from './registrationTypes';
const blank:RegistrationInput={fullName:'',email:'',phone:'',password:'',confirmPassword:'',role:'DONOR',donorKind:'INDIVIDUAL'};
const blankOrg:OrganizationInput={name:'',contactPerson:'',contactPhone:'',address:'',city:'',registrationNumber:''};
const orgFields:{key:keyof OrganizationInput;label:string;required:boolean}[]=[
 {key:'name',label:'Organization name',required:true},{key:'contactPerson',label:'Contact person',required:true},
 {key:'contactPhone',label:'Organization phone',required:true},{key:'address',label:'Address',required:true},
 {key:'city',label:'City',required:true},{key:'registrationNumber',label:'Registration number',required:false},
];
function Field({label,value,onChange,error,type='text',required=true}:{label:string;value:string;onChange:(v:string)=>void;error?:string;type?:string;required?:boolean}){
 const id=label.toLowerCase().replace(/[^a-z0-9]+/g,'-');
 return <label htmlFor={id} className="reg-field"><span>{label}{required?' *':''}</span>
  <input id={id} type={type} required={required} value={value} onChange={e=>onChange(e.target.value)} aria-invalid={!!error} aria-describedby={error?id+'-error':undefined}/>
  {error&&<small id={id+'-error'} role="alert">{error}</small>}</label>;
}
export function RegistrationPage(){
 const [form,setForm]=useState<RegistrationInput>(blank),[org,setOrg]=useState<OrganizationInput>(blankOrg);
 const [step,setStep]=useState(1),[errors,setErrors]=useState<Record<string,string>>({});
 const [busy,setBusy]=useState(false),[failure,setFailure]=useState(''),[success,setSuccess]=useState(false);
 const needsOrg=form.role==='NGO'||(form.role==='DONOR'&&form.donorKind==='ORGANIZATION');
 const set=(key:keyof RegistrationInput,value:string)=>setForm(old=>({...old,[key]:value}));
 const next=(e:FormEvent)=>{e.preventDefault();const issues=validateCommon(form);setErrors(issues);if(!Object.keys(issues).length){setFailure('');setStep(needsOrg?2:3);}};
 const back=()=>{setErrors({});setFailure('');setStep(step===3&&needsOrg?2:1);};
 const nextOrg=(e:FormEvent)=>{e.preventDefault();const issues=validateOrganization(org);setErrors(Object.fromEntries(Object.entries(issues).map(([k,v])=>['organization.'+k,v])));if(!Object.keys(issues).length)setStep(3);};
 const submit=async(e:FormEvent)=>{
  e.preventDefault();
  const commonErrors=validateCommon(form),orgErrors=needsOrg?validateOrganization(org):{};
  setErrors({...commonErrors,...Object.fromEntries(Object.entries(orgErrors).map(([k,v])=>['organization.'+k,v]))});
  if(Object.keys(commonErrors).length){setStep(1);return;}if(Object.keys(orgErrors).length){setStep(2);return;}
  setFailure('');setBusy(true);
  try{
   const payload:RegistrationInput={...form,fullName:form.fullName.trim(),email:form.email.trim().toLowerCase()};
   if(form.role!=='DONOR')delete payload.donorKind;
   if(needsOrg)payload.organization={...org,name:org.name.trim(),contactPerson:org.contactPerson.trim(),address:org.address.trim(),city:org.city.trim(),registrationNumber:org.registrationNumber?.trim()||undefined};
   await registerAccount(payload);setSuccess(true);
  }catch(error){
   if(error instanceof ApiError){
    setFailure(error.status===409?'An account with this email already exists.':error.message);
    if(error.details.length){
     const fields=Object.fromEntries(error.details.map(item=>[item.path,item.message]));setErrors(fields);
     setStep(error.details.some(item=>!item.path.startsWith('organization.'))?1:2);
    }
   }else setFailure('Unable to connect to the server. Please try again.');
  }finally{setBusy(false);}
 };
 if(success)return <section className="registration-panel success-panel" aria-live="polite"><div className="eyebrow">ACCOUNT CREATED</div><h1>Welcome to Bakhsh!</h1><p>Your account was created. Sign in when the login feature becomes available.</p><Link className="btn primary" to="/">Back to home</Link></section>;
 return <section className="registration-page"><div className="registration-panel"><div className="eyebrow">JOIN BAKHSH</div><h1>Good things start here<span>.</span></h1><p>Register to help reduce food waste and serve your community.</p>
  <div className="steps" aria-label="Registration progress"><span className="active">1. Your details</span>{needsOrg&&<span className={step>=2?'active':''}>2. Organization</span>}<span className={step===3?'active':''}>{needsOrg?'3':'2'}. Review</span></div>
  {failure&&<div className="reg-error" role="alert">{failure}</div>}
  {step===1&&<form onSubmit={next} noValidate><div className="registration-grid">
    <Field label="Full name" value={form.fullName} onChange={v=>set('fullName',v)} error={errors.fullName}/>
    <Field label="Email address" type="email" value={form.email} onChange={v=>set('email',v)} error={errors.email}/>
    <Field label="Phone number" type="tel" value={form.phone} onChange={v=>set('phone',v)} error={errors.phone}/>
    <label className="reg-field"><span>Account type *</span><select aria-label="Account type" value={form.role} onChange={e=>{const role=e.target.value as PublicRole;setForm(old=>({...old,role,donorKind:role==='DONOR'?'INDIVIDUAL':undefined}));}}><option value="DONOR">Donor</option><option value="NGO">NGO / Recipient organization</option><option value="VOLUNTEER">Volunteer</option></select></label>
    {form.role==='DONOR'&&<label className="reg-field"><span>Donor type *</span><select aria-label="Donor type" value={form.donorKind} onChange={e=>set('donorKind',e.target.value)}><option value="INDIVIDUAL">Individual / household</option><option value="ORGANIZATION">Organization / business</option></select></label>}
    <Field label="Password" type="password" value={form.password} onChange={v=>set('password',v)} error={errors.password}/>
    <Field label="Confirm password" type="password" value={form.confirmPassword} onChange={v=>set('confirmPassword',v)} error={errors.confirmPassword}/>
  </div><p className="reg-hint">Use 12–128 password characters with upper/lowercase, number and symbol. Phone format: +923001234567.</p>
  <button type="submit" className="btn primary reg-action">Continue →</button></form>}
  {step===2&&<form onSubmit={nextOrg} noValidate><div className="registration-grid">{orgFields.map(field=><Field key={field.key} label={field.label} value={org[field.key]??''} required={field.required} type={field.key==='contactPhone'?'tel':'text'} onChange={value=>setOrg(old=>({...old,[field.key]:value}))} error={errors['organization.'+field.key]}/>)}</div><div className="reg-buttons"><button type="button" className="btn outline" onClick={back}>← Back</button><button type="submit" className="btn primary">Review details →</button></div></form>}
  {step===3&&<form onSubmit={submit}><div className="reg-summary"><h2>Review your details</h2><p><strong>Name:</strong> {form.fullName}</p><p><strong>Email:</strong> {form.email}</p><p><strong>Phone:</strong> {form.phone}</p><p><strong>Account:</strong> {form.role} {form.donorKind??''}</p>{needsOrg&&<p><strong>Organization:</strong> {org.name}, {org.city}</p>}</div><div className="reg-buttons"><button type="button" className="btn outline" onClick={back} disabled={busy}>← Back</button><button type="submit" className="btn primary" disabled={busy}>{busy?'Creating account…':'Create account →'}</button></div></form>}
 </div></section>;
}
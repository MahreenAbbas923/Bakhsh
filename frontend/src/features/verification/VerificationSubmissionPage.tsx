import {useEffect,useState,type FormEvent} from 'react';
import {Link} from 'react-router-dom';
import {ApiError} from '../../services/api/client';
import {getMyVerification,submitVerification,uploadVerificationDocument,type Verification} from '../../services/api/verification';
export function VerificationSubmissionPage(){
 const [verification,setVerification]=useState<Verification|null>(null),[text,setText]=useState(''),[file,setFile]=useState<File|null>(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const reload=async()=>{const r=await getMyVerification();setVerification(r.data.verification);};
 useEffect(()=>{let live=true;getMyVerification().then(r=>{if(live){setVerification(r.data.verification);setText(r.data.verification?.supportingText??'');}}).catch(e=>{if(live)setError(e instanceof ApiError?e.message:'Unable to load your verification');}).finally(()=>{if(live)setLoading(false);});return()=>{live=false;};},[]);
 const canSubmit=!verification||verification.status==='NEEDS_INFO';
 const submit=async(e:FormEvent)=>{e.preventDefault();setError('');setNotice('');
  if(text.trim().length<10){setError('Provide at least 10 characters of supporting information.');return;}
  setBusy(true);try{const r=await submitVerification(text.trim());setVerification(r.data);setNotice('Verification submitted. You can attach supporting documents below.');}catch(e){setError(e instanceof ApiError?e.message:'Submission failed');}finally{setBusy(false);}
 };
 const upload=async(e:FormEvent)=>{e.preventDefault();setError('');setNotice('');
  if(!file){setError('Select a file.');return;}
  if(file.size>5*1024*1024||file.size===0||!['application/pdf','image/png','image/jpeg'].includes(file.type)){setError('Choose a PDF, PNG or JPEG file of up to 5 MB.');return;}
  setBusy(true);try{await uploadVerificationDocument(file);await reload();setNotice('Document uploaded securely.');setFile(null);}catch(e){setError(e instanceof ApiError?e.message:'Upload failed');}finally{setBusy(false);}
 };
 return <section className="registration-page"><div className="registration-panel"><div className="eyebrow">VERIFICATION REQUEST</div><h1>Build <span>trust.</span></h1><p>Provide accurate supporting information. All documents stay private and are accessible only to your account and authorized administrators.</p>
 {error&&<div className="reg-error" role="alert">{error}</div>}{notice&&<p role="status" className="profile-success">{notice}</p>}
 {loading?<p role="status">Loading verification…</p>:<><p><strong>Status:</strong> {verification?.status.replaceAll('_',' ')??'NOT SUBMITTED'}</p>
 {verification?.notes&&<p><strong>Reviewer's request:</strong> {verification.notes}</p>}
 {canSubmit?<form onSubmit={submit}><label className="reg-field">Supporting information<textarea className="verification-textarea" rows={5} value={text} onChange={e=>setText(e.target.value)} minLength={10} maxLength={2000} required placeholder="Describe your identity or organization and the documents you are providing." /></label><button type="submit" className="btn primary reg-action" disabled={busy}>{busy?'Submitting…':verification?'Resubmit verification':'Submit verification'}</button></form>:<p>You cannot submit another request until the current review is completed or additional information is requested.</p>}
 {verification&&['PENDING','NEEDS_INFO'].includes(verification.status)&&<form onSubmit={upload} className="verification-upload"><h2>Supporting documents</h2><p>PDF, PNG or JPEG, max 5 MB each, up to five files. Server checks the actual file signature.</p><label className="reg-field">Private document<input type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" onChange={e=>setFile(e.target.files?.[0]??null)}/></label><button type="submit" className="btn outline reg-action" disabled={busy||verification.documents.length>=5}>Upload document</button><p>{verification.documents.length} / 5 documents uploaded</p></form>}
 <p className="auth-bottom"><Link to="/verification/status">View verification history and status →</Link></p></>}
 </div></section>;
}

import {useEffect,useState,type FormEvent} from 'react';
import {Link,useParams} from 'react-router-dom';
import {ApiError} from '../../services/api/client';
import {decideVerification,downloadVerificationDocument,getVerificationDetails,type Verification} from '../../services/api/verification';
import {VerificationTimeline} from './VerificationStatusPage';
export function AdminVerificationReviewPage(){
 const {id}=useParams(),[item,setItem]=useState<Verification|null>(null),[decision,setDecision]=useState<'APPROVED'|'REJECTED'|'NEEDS_INFO'>('NEEDS_INFO'),[notes,setNotes]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const load=async()=>{if(!id)return;const r=await getVerificationDetails(id);setItem(r.data);};
 useEffect(()=>{let live=true;if(!id){setLoading(false);return;}getVerificationDetails(id).then(r=>{if(live)setItem(r.data);}).catch(e=>{if(live)setError(e instanceof ApiError?e.message:'Could not load submission');}).finally(()=>{if(live)setLoading(false);});return()=>{live=false;};},[id]);
 const submit=async(e:FormEvent)=>{e.preventDefault();if(!id)return;setError('');setNotice('');
  if(notes.trim().length<3){setError('Provide a decision reason (at least 3 characters).');return;}
  setBusy(true);try{await decideVerification(id,decision,notes.trim());await load();setNotice('Decision saved with an audit record.');}catch(e){setError(e instanceof ApiError?e.message:'Could not save decision');}finally{setBusy(false);}
 };
 const download=async(documentId:string,filename:string)=>{
  if(!id)return;setError('');
  try{const blob=await downloadVerificationDocument(id,documentId);const url=URL.createObjectURL(blob);try{const a=document.createElement('a');a.href=url;a.download=filename;a.click();}finally{URL.revokeObjectURL(url);}}catch(e){setError(e instanceof ApiError?e.message:'Download failed');}
 };
 return <section className="registration-page"><div className="registration-panel"><div className="eyebrow">ADMIN REVIEW</div><h1>Review <span>submission.</span></h1><p><Link to="/admin/verifications">← All verification requests</Link></p>
 {error&&<div className="reg-error" role="alert">{error}</div>}{notice&&<p role="status" className="profile-success">{notice}</p>}
 {loading?<p role="status">Loading details…</p>:item&&<><p><strong>Status:</strong> {item.status.replaceAll('_',' ')}</p><p><strong>Submission:</strong> {item.supportingText??'No description'}</p><p><strong>Subject:</strong> {item.organizationId?'Organization':'User'} — {item.subjectOwnerId}</p>
 <h2>Private documents</h2>{item.documents.length?item.documents.map(doc=><div key={doc.id} className="verification-document"><span>{doc.filename}</span><button type="button" onClick={()=>void download(doc.id,doc.filename)}>Download</button></div>):<p>None uploaded.</p>}
 {['PENDING','NEEDS_INFO'].includes(item.status)&&<form onSubmit={submit}><label className="reg-field">Decision<select value={decision} onChange={e=>setDecision(e.target.value as typeof decision)}><option value="NEEDS_INFO">Request more information</option><option value="APPROVED">Approve</option><option value="REJECTED">Reject</option></select></label><label className="reg-field">Decision reason<textarea className="verification-textarea" rows={4} value={notes} onChange={e=>setNotes(e.target.value)} required minLength={3} maxLength={1000}/></label><button className="btn primary reg-action" type="submit" disabled={busy}>{busy?'Saving…':'Record decision'}</button></form>}
 <VerificationTimeline verification={item}/></>}
 </div></section>;
}

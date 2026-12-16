import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {ApiError} from '../../services/api/client';
import {downloadVerificationDocument,getMyVerification,type Verification} from '../../services/api/verification';
export async function savePrivateDocument(verificationId:string,documentId:string,filename:string){
 const blob=await downloadVerificationDocument(verificationId,documentId);
 const url=URL.createObjectURL(blob);
 try{const anchor=document.createElement('a');anchor.href=url;anchor.download=filename;anchor.click();}
 finally{URL.revokeObjectURL(url);}
}
export function VerificationTimeline({verification}:{verification:Verification}){
 return <><h2>Submission history</h2>{verification.submissions.length===0?<p>No submissions recorded.</p>:verification.submissions.map(entry=><div className="verification-event" key={entry.id}><strong>Submitted {new Date(entry.createdAt).toLocaleString()}</strong><p>{entry.notes}</p></div>)}
 <h2>Review history</h2>{verification.decisions.length===0?<p>No reviewer decision yet.</p>:verification.decisions.map(entry=><div className="verification-event" key={entry.id}><strong>{entry.newStatus.replaceAll('_',' ')} — {new Date(entry.createdAt).toLocaleString()}</strong><p>{entry.notes}</p></div>)}</>;
}
export function VerificationStatusPage(){
 const [verification,setVerification]=useState<Verification|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{let alive=true;getMyVerification().then(r=>{if(alive)setVerification(r.data.verification);}).catch(e=>{if(alive)setError(e instanceof ApiError?e.message:'Cannot load verification');}).finally(()=>{if(alive)setLoading(false);});return()=>{alive=false;};},[]);
 const download=async(docId:string,name:string)=>{setError('');try{await savePrivateDocument(verification!.id,docId,name);setNotice('Download requested.');}catch(e){setError(e instanceof ApiError?e.message:'Download failed.');}};
 return <section className="registration-page"><div className="registration-panel"><div className="eyebrow">YOUR VERIFICATION</div><h1>Verification <span>status.</span></h1>{loading?<p role="status">Loading verification…</p>:error?<div className="reg-error" role="alert">{error}</div>:!verification?<><p>No verification has been submitted yet.</p><Link className="btn primary" to="/verification/submit">Submit verification →</Link></>:<>
 <div className="verification-status"><strong>{verification.status.replaceAll('_',' ')}</strong><p>{verification.status==='NEEDS_INFO'?'More information is required before review can continue.':verification.status==='PENDING'?'Your application is awaiting administrator review.':verification.status==='APPROVED'?'Your submission has been approved.':'Your submission was rejected.'}</p></div>
 {verification.notes&&<p><strong>Administrator response:</strong> {verification.notes}</p>}
 {verification.status==='NEEDS_INFO'&&<Link className="btn primary" to="/verification/submit">Provide additional information →</Link>}
 <h2>Supporting documents</h2>{verification.documents.length===0?<p>No supporting documents uploaded.</p>:verification.documents.map(doc=><div className="verification-document" key={doc.id}><span>{doc.filename} ({Math.round(doc.sizeBytes/1024)} KB)</span><button type="button" onClick={()=>void download(doc.id,doc.filename)}>Download</button></div>)}{notice&&<p role="status">{notice}</p>}
 <VerificationTimeline verification={verification}/>
 </>}
 </div></section>;
}

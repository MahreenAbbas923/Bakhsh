import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {ApiError} from '../../services/api/client';
import {getVerificationList} from '../../services/api/verification';
export function AdminVerificationPage(){
 const [items,setItems]=useState<Awaited<ReturnType<typeof getVerificationList>>['data']>([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useEffect(()=>{let alive=true;getVerificationList().then(r=>{if(alive)setItems(r.data);}).catch(e=>{if(alive)setError(e instanceof ApiError?e.message:'Unable to load submissions');}).finally(()=>{if(alive)setLoading(false);});return()=>{alive=false;};},[]);
 return <section className="registration-page"><div className="registration-panel"><div className="eyebrow">ADMINISTRATION</div><h1>Verification <span>reviews.</span></h1>
 {loading?<p role="status">Loading submissions…</p>:error?<p role="alert" className="reg-error">{error}</p>:items.length===0?<p>No verification submissions currently available.</p>:<div>{items.map(v=><article className="verification-event" key={v.id}><strong>{v.status.replaceAll('_',' ')}</strong><p>Subject: {v.organizationId?'Organization':'Individual'} · {v.id}</p><Link to={`/admin/verifications/${v.id}`}>Review submission →</Link></article>)}</div>}
 </div></section>;
}

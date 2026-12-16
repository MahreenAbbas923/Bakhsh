import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {getMyDonations,type DonationSummary,type ListStatus} from '../../services/api/donationManagement';
import './donationManagement.css';
const options:ListStatus[]=['ALL','DRAFT','AVAILABLE','PENDING_REVIEW','ALLOCATED','COMPLETED','CANCELLED','REJECTED','EXPIRED'];
const date=(text:string|null)=>text?new Date(text).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):'Not recorded';
export function DonorDonationsPage(){
 const [status,setStatus]=useState<ListStatus>('ALL'),[search,setSearch]=useState('');
 const [offset,setOffset]=useState(0),[items,setItems]=useState<DonationSummary[]>([]),[total,setTotal]=useState(0);
 const [loading,setLoading]=useState(true),[error,setError]=useState(''),[revision,setRevision]=useState(0);
 useEffect(()=>{
  let live=true;setLoading(true);setError('');
  getMyDonations({status,search,offset}).then(r=>{if(live){setItems(r.data.items);setTotal(r.data.total);}}).catch(err=>{if(live)setError(err instanceof Error?err.message:'Could not load donations');}).finally(()=>{if(live)setLoading(false);});
  return()=>{live=false;};
 },[status,search,offset,revision]);
 return <section className="donor-management"><div className="donor-management-inner">
  <div className="donor-masthead"><div><span className="eyebrow">DONOR · MANAGEMENT</span><h1>My donations</h1><p>Review your saved drafts, published food, history and cancellation details.</p></div><Link to="/donations/new" className="btn primary">Create donation</Link></div>
  <div className="donor-filters"><label>Search food<input aria-label="Search food" value={search} placeholder="Search food name" onChange={e=>{setSearch(e.target.value);setOffset(0);}}/></label><label>Status<select aria-label="Filter status" value={status} onChange={e=>{setStatus(e.target.value as ListStatus);setOffset(0);}}>{options.map(o=><option key={o} value={o}>{o==='ALL'?'All statuses':o.replaceAll('_',' ')}</option>)}</select></label></div>
  {loading?<div role="status" className="donor-state">Loading donations…</div>:error?<div role="alert" className="donor-state donor-state-error">{error}<button type="button" className="btn outline" onClick={()=>setRevision(x=>x+1)}>Retry</button></div>:
   items.length===0?<div className="donor-state"><strong>No donations match these filters.</strong><p>You can create a new draft or adjust your search.</p><Link to="/donations/new" className="btn outline">Create draft</Link></div>:
   <div className="donor-donation-grid">{items.map(d=><article className="donor-donation-card" key={d.id}>
    <div className="donor-card-top"><span className="donor-status">{d.effectivelyExpired?'DEADLINE PASSED':d.status.replaceAll('_',' ')}</span><span className="donor-date">{date(d.createdAt)}</span></div>
    <h2>{d.foodName}</h2><p>{d.quantity??'—'} {d.unit?.toLowerCase()??''} · {d.city??'Pickup city not recorded'}</p>
    <p className="donor-date">Safe-use deadline: {date(d.safeUseBy)}</p><div className="donor-card-links"><Link to={`/donations/${d.id}/details`}>View details</Link>{d.status==='DRAFT'&&<Link to={`/donations/${d.id}/edit`}>Continue draft</Link>}</div>
   </article>)}</div>}
  <div className="donor-pagination"><span>{total} matching donation{total===1?'':'s'}</span><div><button type="button" disabled={offset===0||loading} onClick={()=>setOffset(o=>Math.max(0,o-20))}>Previous</button><button type="button" disabled={offset+20>=total||loading} onClick={()=>setOffset(o=>o+20)}>Next</button></div></div>
 </div></section>;
}

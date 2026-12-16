import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {ApiError} from '../../services/api/client';
import {getDonorDashboard,type DonorDashboardResult,type DashboardAction,type DashboardActivity} from '../../services/api/donorDashboard';
import './donorDashboard.css';

const metricLabels:{key:keyof DonorDashboardResult['stats'];label:string;description:string}[]=[
 {key:'total',label:'Total donations',description:'All of your recorded listings'},
 {key:'available',label:'Available donations',description:'Published and within safe-use time'},
 {key:'allocated',label:'Allocated donations',description:'Currently marked allocated'},
 {key:'completed',label:'Completed donations',description:'Recorded as completed'},
];
const actionLabels:Record<DashboardAction['kind'],string>={
 COMPLETE_DETAILS:'Complete donation information',
 AWAITING_REVIEW:'Awaiting donation review',
 SAFE_USE_DEADLINE:'Safe-use deadline approaching',
 MISSING_DEADLINE:'Safe-use deadline missing',
 VERIFICATION_INFO:'Verification needs more information',
};
const activityLabels:Record<DashboardActivity['type'],string>={
 CREATED:'Donation created',UPDATED:'Donation updated',PUBLISHED:'Donation published',
 ALLOCATED:'Donation allocated',COMPLETED:'Donation completed',CANCELLED:'Donation cancelled',
};
const formatTime=(value:string)=>new Date(value).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
export function DonorDashboardPage(){
 const [data,setData]=useState<DonorDashboardResult|null>(null);
 const [loading,setLoading]=useState(true),[error,setError]=useState('');
 const load=()=>{
  setLoading(true);setError('');
  return getDonorDashboard().then(res=>setData(res.data)).catch(err=>setError(err instanceof ApiError?err.message:'Could not load dashboard. Please try again.')).finally(()=>setLoading(false));
 };
 useEffect(()=>{let mounted=true;getDonorDashboard().then(res=>{if(mounted)setData(res.data);}).catch(err=>{if(mounted)setError(err instanceof ApiError?err.message:'Could not load dashboard. Please try again.');}).finally(()=>{if(mounted)setLoading(false);});return()=>{mounted=false;};},[]);
 return <section className="donor-dashboard">
  <div className="donor-dashboard-inner">
   <div className="donor-dashboard-heading"><div><div className="eyebrow">DONOR WORKSPACE</div><h1>Your impact, <span>at a glance.</span></h1><p>Track recorded surplus-food donations and see what needs attention.</p></div><div className="donor-dashboard-links"><Link className="btn outline" to="/profile/donor">My profile</Link><Link className="btn outline" to="/donations">My donations</Link><Link className="btn outline" to="/donations/new">Create donation</Link><Link className="btn primary" to="/verification/status">Verification status</Link></div></div>
   {loading?<div role="status" className="donor-state">Loading your donation overview…</div>:
    error?<div role="alert" className="donor-state donor-state-error"><p>{error}</p><button type="button" className="btn outline" onClick={()=>void load()}>Try again</button></div>:
    data&&<>
     <div className="donor-stats" aria-label="Donation statistics">{metricLabels.map(item=><article key={item.key} className="donor-stat">
      <span className="donor-stat-label">{item.label}</span><strong className="donor-stat-value">{data.stats[item.key].toLocaleString()}</strong><span className="donor-stat-description">{item.description}</span>
     </article>)}</div>
     {data.stats.total===0&&<div className="donor-state donor-intro" role="status"><strong>No donations recorded yet</strong><p>Start a new donation draft to record food details. Your dashboard will show real activity when records are saved.</p></div>}
     <div className="donor-panels">
      <section className="donor-panel" aria-labelledby="donor-actions"><div className="donor-panel-heading"><h2 id="donor-actions">Pending actions</h2><span>{data.actions.length} shown</span></div>
       {data.actions.length===0?<p className="donor-empty">Nothing currently needs your attention.</p>:<ul className="donor-records">{data.actions.map(a=><li key={a.id}><span className="donor-record-icon" aria-hidden="true">!</span><div><strong>{actionLabels[a.kind]}</strong><p>{a.title}</p>{a.dueAt&&<small>Safe-use deadline: {formatTime(a.dueAt)}</small>}{a.kind==='VERIFICATION_INFO'&&<Link to="/verification/submit" className="donor-small-link">Provide additional information</Link>}{a.kind==='COMPLETE_DETAILS'&&a.donationId&&<Link to={`/donations/${a.donationId}/edit`} className="donor-small-link">Continue this draft</Link>}</div></li>)}</ul>}
      </section>
      <section className="donor-panel" aria-labelledby="donor-activity"><div className="donor-panel-heading"><h2 id="donor-activity">Recent activity</h2><span>Recorded events</span></div>
       {data.recentActivity.length===0?<p className="donor-empty">No donation activity has been recorded yet.</p>:<ol className="donor-records">{data.recentActivity.map(event=><li key={event.id}><span className="donor-record-icon donor-event-dot" aria-hidden="true">•</span><div><strong>{activityLabels[event.type]}</strong><p>{event.donationTitle}</p><small>{formatTime(event.occurredAt)}</small></div></li>)}</ol>}
      </section>
     </div>
     <p className="donor-dashboard-footnote">Counts reflect stored donation statuses. Available excludes expired listings and those without a valid future safe-use deadline. Activity is shown only when an event is recorded.</p>
    </>}
  </div>
 </section>;
}

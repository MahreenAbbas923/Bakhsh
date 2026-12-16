import {useEffect,useState} from 'react';
import {Link,useParams} from 'react-router-dom';
import {cancelDonation,getDonationDetails,getDonationPassport,type DonationDetails,type FoodSafetyPassport} from '../../services/api/donationManagement';
import './donationManagement.css';
const date=(text:string|null)=>text?new Date(text).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):'Not recorded';
function PassportPanel({value}:{value:FoodSafetyPassport}){
 const s=value.snapshot;
 return <section className="donor-detail-section" aria-label="Food Safety Passport">
  <h2>Food Safety Passport</h2><p className="donor-passport-notice">Donor-declared traceability record. This is not government certification, laboratory verification, or independent food inspection.</p>
  <p><strong>Donor at publication:</strong> {value.donorName}</p><p><strong>Publication:</strong> {date(value.submittedAt)}</p>
  <div className="donor-passport-grid">
   <article><h3>Food declaration</h3><p>{s.food.name} · {s.food.quantity??'—'} {s.food.unit??''}</p><p>Category: {s.food.category??'—'}</p><p>Dietary: {s.food.dietaryType??'—'}</p><p>Allergen declaration: {s.food.allergenDisclosure??'—'}</p><p>Named allergens: {s.food.allergens.join(', ')||'None declared'}</p></article>
   <article><h3>Handling declaration</h3><p>Prepared: {date(s.safety.preparedAt)}</p><p>Safe-use by: {date(s.safety.safeUseBy)}</p><p>Storage: {s.safety.storageCondition??'—'}</p><p>Packaging: {s.safety.packagingCondition??'—'}</p><p>Declared: {date(s.safety.handlingDeclaredAt)}</p></article>
   <article><h3>Pickup instructions at publication</h3><p>{s.pickup.location}, {s.pickup.city}</p><p>{s.pickup.address}</p><p>Pickup: {date(s.pickup.startAt)} – {date(s.pickup.endAt)}</p></article>
  </div><h3>Traceability history</h3>
  {value.traceability.events.length?<ol className="donor-history">{value.traceability.events.map(e=><li key={e.id}>{e.type} — {date(e.occurredAt)}{e.reason&&<p>Reason: {e.reason}</p>}</li>)}</ol>:<p>No publication history recorded.</p>}
  <p className="donor-passport-notice">Pickup confirmation, delivery confirmation, recipient observations and issue reports will appear when allocation and rescue workflows are implemented. None are fabricated.</p>
 </section>;
}
export function DonorDonationDetailPage(){
 const {id}=useParams(),[details,setDetails]=useState<DonationDetails|null>(null),[passport,setPassport]=useState<FoodSafetyPassport|null>(null);
 const [loading,setLoading]=useState(true),[passportLoading,setPassportLoading]=useState(false),[error,setError]=useState('');
 const [reason,setReason]=useState(''),[confirming,setConfirming]=useState(false),[saving,setSaving]=useState(false),[message,setMessage]=useState('');
 const [revision,setRevision]=useState(0);
 useEffect(()=>{if(!id)return;let live=true;setLoading(true);setError('');
  getDonationDetails(id).then(r=>{if(live)setDetails(r.data);}).catch(e=>{if(live)setError(e instanceof Error?e.message:'Could not load donation');}).finally(()=>{if(live)setLoading(false);});
  return()=>{live=false;};
 },[id,revision]);
 const loadPassport=async()=>{if(!id)return;setPassportLoading(true);setError('');
  try{setPassport((await getDonationPassport(id)).data);}catch(e){setError(e instanceof Error?e.message:'Cannot load passport');}
  finally{setPassportLoading(false);}
 };
 const cancel=async()=>{if(!id||reason.trim().length<5)return;setSaving(true);setError('');try{
  const result=await cancelDonation(id,reason.trim());setDetails(result.data);setConfirming(false);setMessage('Donation cancelled. Cancellation and history have been saved.');
  if(passport)await loadPassport();
 }catch(e){setError(e instanceof Error?e.message:'Cancellation failed');}finally{setSaving(false);}
 };
 return <section className="donor-management"><div className="donor-management-inner">
  <Link to="/donations" className="donor-back">← All donations</Link>
  {loading?<div role="status" className="donor-state">Loading donation details…</div>:error&&!details?<div role="alert" className="donor-state donor-state-error">{error}<button className="btn outline" onClick={()=>setRevision(x=>x+1)}>Retry</button></div>:
   details&&<><div className="donor-masthead"><div><span className="eyebrow">DONATION · DETAILS</span><h1>{details.donation.foodName}</h1><p>Status: <strong>{details.donation.status}</strong>{details.donation.effectivelyExpired?' · Safe-use deadline passed':''}</p></div>{details.canEdit&&<Link to={`/donations/${id}/edit`} className="btn outline">Edit draft</Link>}</div>
    {message&&<p role="status" className="wizard-success">{message}</p>}{error&&<p role="alert" className="reg-error">{error}</p>}
    <section className="donor-detail-section"><h2>Food & pickup</h2><div className="donor-detail-grid">
     <p><strong>Category:</strong> {details.donation.foodCategory??'Not set'}</p><p><strong>Quantity:</strong> {details.donation.quantity??'—'} {details.donation.unit??''}</p>
     <p><strong>Food description:</strong> {details.donation.description??'Not provided'}</p><p><strong>Dietary:</strong> {details.donation.dietaryType??'Not set'}</p>
     <p><strong>Allergen disclosure:</strong> {details.donation.allergenDisclosure??'Not declared'}</p>
     <p><strong>Safe-use deadline:</strong> {date(details.donation.safeUseBy)}</p><p><strong>Pickup:</strong> {details.donation.pickupLocation??'Not recorded'}, {details.donation.city??''}</p><p><strong>Window:</strong> {date(details.donation.pickupStartAt)} – {date(details.donation.pickupEndAt)}</p>
    </div>{details.donation.cancelledAt&&<p><strong>Cancelled:</strong> {date(details.donation.cancelledAt)} — {details.donation.cancellationReason}</p>}</section>
    <div className="donor-passport-grid"><section className="donor-detail-section"><h2>Allocation</h2><p>{details.allocations.message}</p></section><section className="donor-detail-section"><h2>Delivery progress</h2><p>{details.delivery.message}</p></section></div>
    <section className="donor-detail-section"><h2>Recorded activity</h2>{details.events.length?<ol className="donor-history">{details.events.map(e=><li key={e.id}><strong>{e.type}</strong> · {date(e.occurredAt)}{e.reason&&<p>{e.reason}</p>}</li>)}</ol>:<p>No events recorded.</p>}</section>
    {details.passportAvailable?<div><button type="button" className="btn outline" onClick={()=>void loadPassport()} disabled={passportLoading}>{passportLoading?'Loading passport…':'View Food Safety Passport'}</button>{passport&&<PassportPanel value={passport}/>}</div>:<div className="donor-detail-section"><h2>Food Safety Passport</h2><p>Available after publication of a completed draft. No historical declaration is invented for older records.</p></div>}
    {details.canCancel&&<section className="donor-detail-section"><h2>Cancel donation</h2>{!confirming?<button type="button" className="btn outline" onClick={()=>setConfirming(true)}>Request cancellation</button>:<div><p>Cancelling removes this donation from eligibility and preserves its history.</p><label>Cancellation reason<textarea aria-label="Cancellation reason" maxLength={500} value={reason} onChange={e=>setReason(e.target.value)} placeholder="Why is this donation being cancelled?"/></label><div className="donor-card-links"><button type="button" disabled={saving||reason.trim().length<5} className="btn primary" onClick={()=>void cancel()}>{saving?'Cancelling…':'Confirm cancellation'}</button><button type="button" className="btn outline" onClick={()=>setConfirming(false)} disabled={saving}>Keep donation</button></div></div>}</section>}
   </>}
 </div></section>;
}

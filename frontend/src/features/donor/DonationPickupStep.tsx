import type {PickupFields} from './wizardSchedule';
type Props={value:PickupFields;onChange:(next:PickupFields)=>void;onBack:()=>void;onSave:()=>void;onNext:()=>void;busy:boolean};
export function DonationPickupStep({value,onChange,onBack,onSave,onNext,busy}:Props){
 const set=<K extends keyof PickupFields>(key:K,v:PickupFields[K])=>onChange({...value,[key]:v});
 return <section aria-label="Pickup step"><h2>Step 3 · Pickup information</h2><p className="wizard-hint">Enter a text address or recognizable landmark. Pickup must finish before the declared safe-use deadline. No map API is required.</p>
  <div className="wizard-grid">
   <label className="reg-field">Pickup location name *<input required value={value.pickupLocation} maxLength={160} onChange={e=>set('pickupLocation',e.target.value)} placeholder="e.g. Main reception, Gate 2"/></label>
   <label className="reg-field">City *<input required value={value.city} maxLength={100} onChange={e=>set('city',e.target.value)} placeholder="Islamabad"/></label>
   <label className="reg-field wizard-wide">Address or landmark *<textarea required rows={2} maxLength={500} value={value.address} onChange={e=>set('address',e.target.value)} placeholder="Street, building, block or recognizable landmark"/></label>
   <label className="reg-field">Pickup start (local date/time) *<input type="datetime-local" value={value.pickupStartLocal} onChange={e=>set('pickupStartLocal',e.target.value)} required/></label>
   <label className="reg-field">Pickup end (local date/time) *<input type="datetime-local" value={value.pickupEndLocal} onChange={e=>set('pickupEndLocal',e.target.value)} required/></label>
   <label className="reg-field">Contact person *<input required maxLength={120} value={value.contactPerson} onChange={e=>set('contactPerson',e.target.value)}/></label>
   <label className="reg-field">Contact phone *<input required type="tel" value={value.contactPhone} onChange={e=>set('contactPhone',e.target.value)} placeholder="+923001234567"/></label>
   <label className="reg-field wizard-wide">Collection instructions<textarea rows={3} maxLength={1000} value={value.instructions} onChange={e=>set('instructions',e.target.value)} placeholder="Instructions for finding the pickup point or arranging handover"/></label>
  </div>
  <div className="wizard-actions">
   <button type="button" className="btn outline" onClick={onBack} disabled={busy}>← Food safety</button>
   <button type="button" className="btn outline" onClick={onSave} disabled={busy}>{busy?'Saving…':'Save draft'}</button>
   <button type="button" className="btn primary" onClick={onNext} disabled={busy}>{busy?'Saving…':'Review draft →'}</button>
  </div>
 </section>;
}

import type {SafetyFields} from './wizardSchedule';
type Props={value:SafetyFields;onChange:(next:SafetyFields)=>void;onBack:()=>void;onSave:()=>void;onNext:()=>void;busy:boolean};
export function DonationSafetyStep({value,onChange,onBack,onSave,onNext,busy}:Props){
 const set=<K extends keyof SafetyFields>(key:K,v:SafetyFields[K])=>onChange({...value,[key]:v});
 return <section aria-label="Food Safety step">
  <h2>Step 2 · Food safety declarations</h2><p className="wizard-hint">These are donor-provided details, not independent food safety certification. No automatic safety duration is calculated.</p>
  <div className="wizard-grid">
   <label className="reg-field">Preparation date *<input type="date" value={value.preparedDate} onChange={e=>set('preparedDate',e.target.value)} required/></label>
   <label className="reg-field">Preparation time *<input type="time" value={value.preparedTime} onChange={e=>set('preparedTime',e.target.value)} required/></label>
   <label className="reg-field wizard-wide">Safe-use deadline (local date/time) *<input type="datetime-local" value={value.safeUseLocal} onChange={e=>set('safeUseLocal',e.target.value)} required/></label>
   <label className="reg-field">Storage condition *<select value={value.storageCondition} onChange={e=>set('storageCondition',e.target.value as SafetyFields['storageCondition'])}>
    <option value="REFRIGERATED">Refrigerated</option><option value="FROZEN">Frozen</option><option value="ROOM_TEMPERATURE">Room temperature</option><option value="OTHER">Other</option></select></label>
   <label className="reg-field">Storage details<input maxLength={500} value={value.storageDetails} onChange={e=>set('storageDetails',e.target.value)} placeholder="Temperature, duration, or other condition"/></label>
   <label className="reg-field">Packaging condition *<select value={value.packagingCondition} onChange={e=>set('packagingCondition',e.target.value as SafetyFields['packagingCondition'])}>
    <option value="SEALED">Sealed</option><option value="PROPERLY_PACKED">Properly packed</option><option value="OPEN_CONTAINER">Open container</option><option value="OTHER">Other</option></select></label>
   <label className="reg-field">Packaging explanation<input maxLength={500} value={value.packagingDetails} onChange={e=>set('packagingDetails',e.target.value)} placeholder="Optional explanation"/></label>
  </div>
  <label className="wizard-declaration"><input type="checkbox" checked={value.handlingConfirmed} onChange={e=>set('handlingConfirmed',e.target.checked)}/><span>I confirm the preparation, storage, packaging and handling information provided is accurate to the best of my knowledge. This does not certify food safety.</span></label>
  <div className="wizard-actions">
   <button type="button" className="btn outline" onClick={onBack} disabled={busy}>← Food details</button>
   <button type="button" className="btn outline" onClick={onSave} disabled={busy}>{busy?'Saving…':'Save draft'}</button>
   <button type="button" className="btn primary" onClick={onNext} disabled={busy}>{busy?'Saving…':'Save & continue →'}</button>
  </div>
 </section>;
}

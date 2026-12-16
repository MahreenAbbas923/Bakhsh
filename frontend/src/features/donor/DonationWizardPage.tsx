import {useEffect,useRef,useState,type FormEvent} from 'react';
import {Link,useNavigate,useParams} from 'react-router-dom';
import {ApiError} from '../../services/api/client';
import {createDonationDraft,updateDonationFoodDetails,getDonationDraft,getDonationImage,uploadDonationImage,FOOD_CATEGORIES,FOOD_UNITS,DIETARY_TYPES,type FoodCategory,type FoodUnit,type DietaryType,type FoodDetailsInput,type DonationDraft,type AllergenDisclosure,type PublicationCheck,checkDonationPublication,publishDonation} from '../../services/api/donationDrafts';
import {DonationSafetyStep} from './DonationSafetyStep';
import {DonationPickupStep} from './DonationPickupStep';
import {emptySafety,emptyPickup,savedSafetyToFields,savedPickupToFields,safetyPayload,pickupPayload,type SafetyFields,type PickupFields} from './wizardSchedule';
import {updateDonationFoodSafety,updateDonationPickup} from '../../services/api/donationDrafts';
import './donationWizard.css';

const categories:Record<FoodCategory,string>={COOKED_MEALS:'Cooked meals',BAKERY:'Bakery',FRUITS:'Fruits',VEGETABLES:'Vegetables',DAIRY:'Dairy',PACKAGED_FOOD:'Packaged food',OTHER:'Other'};
const units:Record<FoodUnit,string>={KILOGRAMS:'Kilograms',GRAMS:'Grams',LITRES:'Litres',MILLILITRES:'Millilitres',PIECES:'Pieces',PACKS:'Packs',PORTIONS:'Portions'};
const diet:Record<DietaryType,string>={VEGETARIAN:'Vegetarian',NON_VEGETARIAN:'Non-vegetarian'};
type Fields={foodName:string;foodCategory:FoodCategory;description:string;quantity:string;unit:FoodUnit;dietaryType:DietaryType;dietaryDetails:string;allergens:string;allergenDisclosure:AllergenDisclosure};
const blank:Fields={foodName:'',foodCategory:'COOKED_MEALS',description:'',quantity:'',unit:'PORTIONS',dietaryType:'VEGETARIAN',dietaryDetails:'',allergens:'',allergenDisclosure:'UNKNOWN'};
function validate(form:Fields):string|null{
 if(form.foodName.trim().length<2)return 'Enter a food name (at least two characters).';
 if(!FOOD_CATEGORIES.includes(form.foodCategory))return 'Choose a valid food category.';
 if(!FOOD_UNITS.includes(form.unit))return 'Choose a valid quantity unit.';
 const amount=Number(form.quantity);
 if(!form.quantity||!Number.isFinite(amount)||amount<=0||amount>999999999.999||Math.round(amount*1000)!==amount*1000)return 'Quantity must be greater than zero, with up to three decimal places.';
 if(!DIETARY_TYPES.includes(form.dietaryType))return 'Select a dietary type.';
 if(form.description.trim().length>2000||form.dietaryDetails.trim().length>1000)return 'Please shorten the description or dietary details.';
 const allergens=form.allergens.split(',').map(s=>s.trim()).filter(Boolean);
 if(allergens.length>20||allergens.some(s=>s.length>80)||new Set(allergens.map(s=>s.toLowerCase())).size!==allergens.length)return 'Use up to 20 unique allergens, separated by commas.';
 if(form.allergenDisclosure==='DECLARED'&&allergens.length===0)return 'Enter at least one declared allergen.';
 if(form.allergenDisclosure==='NONE_KNOWN'&&allergens.length>0)return 'None known requires an empty allergen list.';
 return null;
}
function toInput(form:Fields):FoodDetailsInput{
 return {foodName:form.foodName.trim(),foodCategory:form.foodCategory,description:form.description.trim()||null,
  quantity:Number(form.quantity),unit:form.unit,dietaryType:form.dietaryType,dietaryDetails:form.dietaryDetails.trim()||null,
  allergens:form.allergens.split(',').map(s=>s.trim()).filter(Boolean),allergenDisclosure:form.allergenDisclosure};
}
const fromDraft=(d:DonationDraft):Fields=>({foodName:d.foodName,foodCategory:d.foodCategory,description:d.description??'',quantity:String(d.quantity),unit:d.unit,dietaryType:d.dietaryType,dietaryDetails:d.dietaryDetails??'',allergens:d.allergens.join(', '),allergenDisclosure:d.allergenDisclosure??'UNKNOWN'});
export function DonationWizardPage(){
 const {id}=useParams(),navigate=useNavigate();
 const newlyCreatedDraft=useRef<string|null>(null);
 const [form,setForm]=useState<Fields>(blank),[file,setFile]=useState<File|null>(null);
 const [draft,setDraft]=useState<DonationDraft|null>(null),[preview,setPreview]=useState<string|null>(null);
 const [loading,setLoading]=useState(!!id),[saving,setSaving]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [step,setStep]=useState<1|2|3|4>(1);
 const [safety,setSafety]=useState<SafetyFields>(emptySafety);
 const [pickup,setPickup]=useState<PickupFields>(emptyPickup);
 const [publicationCheck,setPublicationCheck]=useState<PublicationCheck|null>(null);
 const [checkingPublication,setCheckingPublication]=useState(false);
 const [publishing,setPublishing]=useState(false);
 const [published,setPublished]=useState(false);
 const draftId=draft?.id,draftUpdatedAt=draft?.updatedAt;
 useEffect(()=>{
  if(step!==4||!draftId||published)return;
  let active=true;
  setCheckingPublication(true);setPublicationCheck(null);
  checkDonationPublication(draftId).then(result=>{if(active)setPublicationCheck(result.data);}).catch(err=>{if(active)setError(err instanceof Error?err.message:'Unable to validate donation');}).finally(()=>{if(active)setCheckingPublication(false);});
  return()=>{active=false;};
 },[step,draftId,draftUpdatedAt,published]);
 const change=<K extends keyof Fields>(key:K,value:Fields[K])=>setForm(previous=>({...previous,[key]:value}));
 useEffect(()=>{
  if(!id){setForm(blank);setDraft(null);setFile(null);setSafety(emptySafety);setPickup(emptyPickup);setStep(1);setLoading(false);return;}
  if(newlyCreatedDraft.current===id){newlyCreatedDraft.current=null;setLoading(false);return;}
  let alive=true;setLoading(true);setError('');setStep(1);
  getDonationDraft(id).then(result=>{if(alive){setDraft(result.data);setForm(fromDraft(result.data));setSafety(result.data.foodSafety?savedSafetyToFields(result.data.foodSafety):emptySafety);setPickup(result.data.pickup?savedPickupToFields(result.data.pickup):emptyPickup);}}).catch(err=>{if(alive)setError(err instanceof ApiError?err.message:'Unable to load draft');}).finally(()=>{if(alive)setLoading(false);});
  return()=>{alive=false;};
 },[id]);
 useEffect(()=>{
  if(!file){setPreview(null);return;}
  const url=URL.createObjectURL(file);setPreview(url);return()=>URL.revokeObjectURL(url);
 },[file]);
 const pickFile=(f:File|null)=>{
  setError('');
  if(f&&(f.size===0||f.size>5*1024*1024||!['image/png','image/jpeg'].includes(f.type))){setError('Choose a PNG or JPEG image, up to 5 MB.');setFile(null);return;}
  setFile(f);
 };
 async function save(continueNext:boolean){
  const issue=validate(form);if(issue){setError(issue);return;}
  setSaving(true);setError('');setNotice('');
  try{
   let result=draft??(await createDonationDraft(toInput(form))).data;
   if(draft)result=(await updateDonationFoodDetails(result.id,toInput(form))).data;
   setDraft(result);
   if(id!==result.id){newlyCreatedDraft.current=result.id;navigate(`/donations/${result.id}/edit`,{replace:true});}
   if(file){result=(await uploadDonationImage(result.id,file)).data;setDraft(result);setFile(null);}
   setNotice('Food details saved as a private draft.');
   if(continueNext)setStep(2);
  }catch(err){setError(err instanceof ApiError?err.message:'Unable to save donation draft. Try again.');}
  finally{setSaving(false);}
 }
 async function saveSafety(continueNext:boolean){
  if(!draft){setError('Save Food Details before continuing.');setStep(1);return;}
  setSaving(true);setError('');setNotice('');
  try{
   const payload=safetyPayload(safety);
   const result=await updateDonationFoodSafety(draft.id,payload);
   setDraft(result.data);setNotice('Food safety declaration saved to your draft.');
   if(continueNext)setStep(3);
  }catch(err){setError(err instanceof ApiError?err.message:err instanceof Error?err.message:'Unable to save food safety details.');}
  finally{setSaving(false);}
 }
 async function savePickup(continueNext:boolean){
  if(!draft?.foodSafety){setError('Save Food Safety before pickup details.');setStep(2);return;}
  setSaving(true);setError('');setNotice('');
  try{
   const payload=pickupPayload(pickup,draft.foodSafety);
   const result=await updateDonationPickup(draft.id,payload);
   setDraft(result.data);setNotice('Pickup details saved to your draft.');
   if(continueNext)setStep(4);
  }catch(err){setError(err instanceof ApiError?err.message:err instanceof Error?err.message:'Unable to save pickup details.');}
  finally{setSaving(false);}
 }
 async function publish(){
  if(!draft?.id||!publicationCheck?.readyToPublish)return;
  setPublishing(true);setError('');
  try{
   const result=await publishDonation(draft.id);
   if(result.data.status==='AVAILABLE'&&result.data.matchingEligible){setPublished(true);setPublicationCheck(result.data);}
   else setError('Publishing did not complete. Please check the donation.');
  }catch(err){
   setError(err instanceof ApiError?err.message:'Unable to publish. Review the latest eligibility status.');
   try{const refreshed=await checkDonationPublication(draft.id);setPublicationCheck(refreshed.data);}catch{/* Original error remains visible. */}
  }finally{setPublishing(false);}
 }
 const move=(next:1|2|3|4)=>{setError('');setNotice('');setStep(next);};
 const submit=(e:FormEvent)=>{e.preventDefault();void save(false);};
 if(loading)return <section className="wizard-shell"><div role="status" className="wizard-panel">Loading donation draft…</div></section>;
 return <section className="wizard-shell"><div className="wizard-panel">
  <div className="eyebrow">DONOR · NEW DONATION</div><h1>Create a <span>donation.</span></h1><p>Your food details are saved privately. A draft remains private until you explicitly publish it from the final review, after eligibility checks.</p>
  <nav className="wizard-steps" aria-label="Donation wizard progress">
   <button type="button" className={step===1?'active':''} onClick={()=>move(1)}>1. Food details</button>
   <button type="button" className={step===2?'active':''} disabled={!draft} onClick={()=>move(2)}>2. Food safety</button>
   <button type="button" className={step===3?'active':''} disabled={!draft?.foodSafety} onClick={()=>move(3)}>3. Pickup details</button>
   <button type="button" className={step===4?'active':''} disabled={!draft?.foodSafety||!draft?.pickup} onClick={()=>move(4)}>4. Review</button>
  </nav>
  {error&&<div className="reg-error" role="alert">{error}</div>}{notice&&<p role="status" className="wizard-success">{notice}</p>}
  {published?<div role="status" className="wizard-next"><h2>Donation published</h2><p>Your donation is now AVAILABLE and eligible for future matching while its safety and pickup deadlines remain valid. Food-safety details remain donor declarations, not certification.</p><Link className="btn primary" to="/workspace/donor">Go to donor dashboard</Link></div>:
   step===2?<DonationSafetyStep value={safety} onChange={setSafety} onBack={()=>move(1)} onSave={()=>void saveSafety(false)} onNext={()=>void saveSafety(true)} busy={saving}/>:
   step===3?<DonationPickupStep value={pickup} onChange={setPickup} onBack={()=>move(2)} onSave={()=>void savePickup(false)} onNext={()=>void savePickup(true)} busy={saving}/>:
   step===4&&draft?.foodSafety&&draft.pickup?<section className="wizard-review" aria-label="Donation review">
     <h2>Review your saved donation</h2>
     <p>Your donation remains a <strong>private DRAFT</strong> until you choose Publish. Donor declarations are not independent food-safety certification.</p>
     <div className="wizard-review-list">
      <article><h3>Food details</h3><p><strong>Food:</strong> {draft.foodName}</p><p><strong>Category:</strong> {categories[draft.foodCategory]}</p><p><strong>Quantity:</strong> {draft.quantity} {units[draft.unit]}</p><p><strong>Dietary type:</strong> {diet[draft.dietaryType]}</p><p><strong>Allergen disclosure:</strong> {draft.allergenDisclosure??'Not declared'}</p><p><strong>Allergens:</strong> {draft.allergens.length?draft.allergens.join(', '):'No named allergens'}</p></article>
      <article><h3>Food safety declaration</h3><p><strong>Prepared:</strong> {draft.foodSafety.preparedAt}</p><p><strong>Safe-use deadline:</strong> {draft.foodSafety.safeUseBy}</p><p><strong>Storage:</strong> {draft.foodSafety.storageCondition.replaceAll('_',' ')}</p><p><strong>Packaging:</strong> {draft.foodSafety.packagingCondition.replaceAll('_',' ')}</p><p>Declared by donor; not independently certified.</p></article>
      <article><h3>Pickup</h3><p><strong>Location:</strong> {draft.pickup.pickupLocation}, {draft.pickup.city}</p><p><strong>Address:</strong> {draft.pickup.address}</p><p><strong>Window:</strong> {draft.pickup.pickupStartAt} – {draft.pickup.pickupEndAt}</p><p><strong>Contact:</strong> {draft.pickup.contactPerson}, {draft.pickup.contactPhone}</p></article>
     </div>
     {checkingPublication?<p role="status">Checking donation completeness and matching eligibility…</p>:
      publicationCheck&&<div className="wizard-publication" aria-label="Publishing readiness">
       <h3>Publication readiness</h3>
       <p>Food-safety information: <strong>{publicationCheck.foodSafetyComplete?'Complete declaration':'Incomplete'}</strong>. Donor verification: <strong>{publicationCheck.donorEligible?'Approved':'Not approved'}</strong>.</p>
       {publicationCheck.issues.length>0?<><p>Before publishing, resolve:</p><ul>{publicationCheck.issues.map(issue=><li key={issue}>{issue}</li>)}</ul><Link to="/verification/status">View donor verification</Link></>:<p className="wizard-success">All required checks passed. You can publish this donation.</p>}
      </div>}
     <div className="wizard-actions"><button className="btn outline" type="button" onClick={()=>move(3)} disabled={publishing}>← Edit pickup</button><Link className="btn outline" to="/workspace/donor">Save & leave draft</Link><button className="btn primary" type="button" disabled={publishing||checkingPublication||!publicationCheck?.readyToPublish} onClick={()=>void publish()}>{publishing?'Publishing…':'Publish donation'}</button></div>
    </section>:
  <form onSubmit={submit} noValidate><div className="wizard-grid">
   <label className="reg-field">Food name *<input value={form.foodName} maxLength={160} onChange={e=>change('foodName',e.target.value)} placeholder="e.g. Fresh cooked rice" required/></label>
   <label className="reg-field">Food category *<select value={form.foodCategory} onChange={e=>change('foodCategory',e.target.value as FoodCategory)}>{FOOD_CATEGORIES.map(category=><option value={category} key={category}>{categories[category]}</option>)}</select></label>
   <label className="reg-field wizard-wide">Description<textarea rows={3} maxLength={2000} value={form.description} onChange={e=>change('description',e.target.value)} placeholder="What does this food include?"/></label>
   <label className="reg-field">Quantity *<input type="number" min="0.001" max="999999999.999" step="0.001" value={form.quantity} onChange={e=>change('quantity',e.target.value)} placeholder="e.g. 10" required/></label>
   <label className="reg-field">Unit *<select value={form.unit} onChange={e=>change('unit',e.target.value as FoodUnit)}>{FOOD_UNITS.map(unit=><option key={unit} value={unit}>{units[unit]}</option>)}</select></label>
   <label className="reg-field">Food type *<select value={form.dietaryType} onChange={e=>change('dietaryType',e.target.value as DietaryType)}>{DIETARY_TYPES.map(d=> <option key={d} value={d}>{diet[d]}</option>)}</select></label>
   <label className="reg-field">Dietary details<input value={form.dietaryDetails} maxLength={1000} onChange={e=>change('dietaryDetails',e.target.value)} placeholder="e.g. halal, gluten-free if confirmed"/></label>
   <label className="reg-field wizard-wide">Allergen disclosure *<select value={form.allergenDisclosure} onChange={e=>change('allergenDisclosure',e.target.value as AllergenDisclosure)}><option value="UNKNOWN">Unknown / not declared yet</option><option value="NONE_KNOWN">None known (donor declaration)</option><option value="DECLARED">I declare the allergens listed below</option></select></label>
   <label className="reg-field wizard-wide">Allergens (comma-separated)<input value={form.allergens} onChange={e=>change('allergens',e.target.value)} placeholder="e.g. peanuts, milk, wheat"/><small className="wizard-hint">Enter only allergens you know are present. Nothing is inferred automatically.</small></label>
   <label className="reg-field wizard-wide">Food image (PNG or JPEG, max 5 MB)<input type="file" accept="image/png,image/jpeg" onChange={e=>pickFile(e.target.files?.[0]??null)}/>
    {preview&&<img className="wizard-preview" src={preview} alt="Selected food preview"/>}
    {!preview&&draft?.image&&<span className="wizard-hint">Stored securely: {draft.image.filename}</span>}
    {draft?.image&&<button type="button" className="wizard-image-button" onClick={async()=>{
     try{const blob=await getDonationImage(draft.id);const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.click();setTimeout(()=>URL.revokeObjectURL(url),60_000);}catch{setError('Unable to open saved image');}
    }}>View saved image</button>}
   </label>
  </div><div className="wizard-actions"><Link to="/workspace/donor" className="btn outline">← Dashboard</Link><button type="submit" className="btn outline" disabled={saving}>{saving?'Saving…':'Save draft'}</button><button type="button" className="btn primary" disabled={saving} onClick={()=>void save(true)}>{saving?'Saving…':'Save & continue →'}</button></div>
  </form>}
 </div></section>;
}

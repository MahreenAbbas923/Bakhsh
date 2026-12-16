import {useEffect,useState,type FormEvent} from 'react';
import {Link,useNavigate,useParams} from 'react-router-dom';
import {ApiError} from '../../services/api/client';
import {createDonationDraft,updateDonationFoodDetails,getDonationDraft,getDonationImage,uploadDonationImage,FOOD_CATEGORIES,FOOD_UNITS,DIETARY_TYPES,type FoodCategory,type FoodUnit,type DietaryType,type FoodDetailsInput,type DonationDraft} from '../../services/api/donationDrafts';
import './donationWizard.css';

const categories:Record<FoodCategory,string>={COOKED_MEALS:'Cooked meals',BAKERY:'Bakery',FRUITS:'Fruits',VEGETABLES:'Vegetables',DAIRY:'Dairy',PACKAGED_FOOD:'Packaged food',OTHER:'Other'};
const units:Record<FoodUnit,string>={KILOGRAMS:'Kilograms',GRAMS:'Grams',LITRES:'Litres',MILLILITRES:'Millilitres',PIECES:'Pieces',PACKS:'Packs',PORTIONS:'Portions'};
const diet:Record<DietaryType,string>={VEGETARIAN:'Vegetarian',NON_VEGETARIAN:'Non-vegetarian'};
type Fields={foodName:string;foodCategory:FoodCategory;description:string;quantity:string;unit:FoodUnit;dietaryType:DietaryType;dietaryDetails:string;allergens:string};
const blank:Fields={foodName:'',foodCategory:'COOKED_MEALS',description:'',quantity:'',unit:'PORTIONS',dietaryType:'VEGETARIAN',dietaryDetails:'',allergens:''};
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
 return null;
}
function toInput(form:Fields):FoodDetailsInput{
 return {foodName:form.foodName.trim(),foodCategory:form.foodCategory,description:form.description.trim()||null,
  quantity:Number(form.quantity),unit:form.unit,dietaryType:form.dietaryType,dietaryDetails:form.dietaryDetails.trim()||null,
  allergens:form.allergens.split(',').map(s=>s.trim()).filter(Boolean)};
}
const fromDraft=(d:DonationDraft):Fields=>({foodName:d.foodName,foodCategory:d.foodCategory,description:d.description??'',quantity:String(d.quantity),unit:d.unit,dietaryType:d.dietaryType,dietaryDetails:d.dietaryDetails??'',allergens:d.allergens.join(', ')});
export function DonationWizardPage(){
 const {id}=useParams(),navigate=useNavigate();
 const [form,setForm]=useState<Fields>(blank),[file,setFile]=useState<File|null>(null);
 const [draft,setDraft]=useState<DonationDraft|null>(null),[preview,setPreview]=useState<string|null>(null);
 const [loading,setLoading]=useState(!!id),[saving,setSaving]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [step,setStep]=useState<1|2>(1);
 const change=<K extends keyof Fields>(key:K,value:Fields[K])=>setForm(previous=>({...previous,[key]:value}));
 useEffect(()=>{
  if(!id){setForm(blank);setDraft(null);setFile(null);setStep(1);setLoading(false);return;}
  if(draft?.id===id){setLoading(false);return;}
  let alive=true;setLoading(true);setError('');setStep(1);
  getDonationDraft(id).then(result=>{if(alive){setDraft(result.data);setForm(fromDraft(result.data));}}).catch(err=>{if(alive)setError(err instanceof ApiError?err.message:'Unable to load draft');}).finally(()=>{if(alive)setLoading(false);});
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
   if(id!==result.id)navigate(`/donations/${result.id}/edit`,{replace:true});
   if(file){result=(await uploadDonationImage(result.id,file)).data;setDraft(result);setFile(null);}
   setNotice('Food details saved as a private draft.');
   if(continueNext)setStep(2);
  }catch(err){setError(err instanceof ApiError?err.message:'Unable to save donation draft. Try again.');}
  finally{setSaving(false);}
 }
 const submit=(e:FormEvent)=>{e.preventDefault();void save(false);};
 if(loading)return <section className="wizard-shell"><div role="status" className="wizard-panel">Loading donation draft…</div></section>;
 return <section className="wizard-shell"><div className="wizard-panel">
  <div className="eyebrow">DONOR · NEW DONATION</div><h1>Create a <span>donation.</span></h1><p>Your food details are saved privately. Your donation will not be published at this stage.</p>
  <nav className="wizard-steps" aria-label="Donation wizard progress"><span className={step===1?'active':''}>1. Food details</span><span className={step===2?'active':''}>2. Food safety</span><span>3. Pickup details</span></nav>
  {error&&<div className="reg-error" role="alert">{error}</div>}{notice&&<p role="status" className="wizard-success">{notice}</p>}
  {step===2?<div className="wizard-next"><h2>Food details saved</h2><p>Food safety is the next wizard stage. Its form is intentionally not implemented in this step. Your draft is saved and you can return to edit it at any time.</p><button className="btn outline" type="button" onClick={()=>setStep(1)}>← Back to food details</button><Link className="btn primary" to="/workspace/donor">Back to dashboard</Link></div>:
  <form onSubmit={submit} noValidate><div className="wizard-grid">
   <label className="reg-field">Food name *<input value={form.foodName} maxLength={160} onChange={e=>change('foodName',e.target.value)} placeholder="e.g. Fresh cooked rice" required/></label>
   <label className="reg-field">Food category *<select value={form.foodCategory} onChange={e=>change('foodCategory',e.target.value as FoodCategory)}>{FOOD_CATEGORIES.map(category=><option value={category} key={category}>{categories[category]}</option>)}</select></label>
   <label className="reg-field wizard-wide">Description<textarea rows={3} maxLength={2000} value={form.description} onChange={e=>change('description',e.target.value)} placeholder="What does this food include?"/></label>
   <label className="reg-field">Quantity *<input type="number" min="0.001" max="999999999.999" step="0.001" value={form.quantity} onChange={e=>change('quantity',e.target.value)} placeholder="e.g. 10" required/></label>
   <label className="reg-field">Unit *<select value={form.unit} onChange={e=>change('unit',e.target.value as FoodUnit)}>{FOOD_UNITS.map(unit=><option key={unit} value={unit}>{units[unit]}</option>)}</select></label>
   <label className="reg-field">Food type *<select value={form.dietaryType} onChange={e=>change('dietaryType',e.target.value as DietaryType)}>{DIETARY_TYPES.map(d=> <option key={d} value={d}>{diet[d]}</option>)}</select></label>
   <label className="reg-field">Dietary details<input value={form.dietaryDetails} maxLength={1000} onChange={e=>change('dietaryDetails',e.target.value)} placeholder="e.g. halal, gluten-free if confirmed"/></label>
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

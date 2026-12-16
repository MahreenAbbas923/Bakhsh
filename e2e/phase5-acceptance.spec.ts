import {test,expect} from '@playwright/test';
import {randomUUID} from 'node:crypto';
const base='http://127.0.0.1:5000/api';
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScL/nwAAAABJRU5ErkJggg==','base64');

test('Phase 5 acceptance: donor wizard, protected image, publication, passport, cancellation and ownership',async({page,request})=>{
 test.skip(!process.env.ADMIN_BOOTSTRAP_EMAIL||!process.env.ADMIN_BOOTSTRAP_PASSWORD,'CI controlled administrator required');
 test.setTimeout(120_000);
 const password='Phase5-Acceptance-Strong1!',unique=randomUUID();
 const emailA=`acceptance-a-${unique}@example.invalid`,emailB=`acceptance-b-${unique}@example.invalid`;
 const register=async(email:string)=>{
  const r=await request.post(base+'/auth/register',{data:{
   email,fullName:email===emailA?'Acceptance Donor A':'Acceptance Donor B',
   phone:'+923001234567',password,confirmPassword:password,role:'DONOR',donorKind:'INDIVIDUAL',
  }});
  expect(r.status()).toBe(201);
 };
 await register(emailA);await register(emailB);
 const login=async(email:string,pass:string)=>{
  const r=await request.post(base+'/auth/login',{data:{email,password:pass}});
  expect(r.status()).toBe(200);
  return {Authorization:`Bearer ${(await r.json()).data.accessToken as string}`};
 };
 const a=await login(emailA,password),b=await login(emailB,password);
 const verification=await request.post(base+'/verifications/me',{headers:a,data:{supportingText:'Controlled Phase 5 donor verification'}});
 expect(verification.status()).toBe(201);
 const verificationId=(await verification.json()).data.id as string;
 const admin=await login(process.env.ADMIN_BOOTSTRAP_EMAIL!,process.env.ADMIN_BOOTSTRAP_PASSWORD!);
 const approve=await request.post(base+`/admin/verifications/${verificationId}/decision`,{
  headers:admin,data:{decision:'APPROVED',notes:'Verified controlled acceptance donor'},
 });
 expect(approve.status()).toBe(200);

 await page.goto('/login');await page.getByLabel(/email address/i).fill(emailA);
 await page.getByLabel(/^password/i).fill(password);
 await page.getByRole('button',{name:/sign in/i}).click();
 await expect(page).toHaveURL(/\/account/);
 await page.goto('/workspace/donor');
 await expect(page.getByText('Total donations').locator('..')).toContainText('0');
 await expect(page.getByText('No donation activity has been recorded yet.')).toBeVisible();

 await page.goto('/donations/new');
 await page.getByLabel(/food name/i).fill('Acceptance Rice Meals');
 await page.getByLabel(/quantity/i).fill('12.5');
 await page.getByLabel('Allergens (comma-separated)').fill('Wheat');
 await page.getByLabel(/allergen disclosure/i).selectOption('DECLARED');
 await page.getByLabel(/food image/i).setInputFiles({name:'rice.png',mimeType:'image/png',buffer:png});
 await expect(page.getByAltText('Selected food preview')).toBeVisible();
 await page.getByRole('button',{name:'Save & continue →'}).click();
 await expect(page).toHaveURL(/\/donations\/[0-9a-f-]+\/edit/);
 const id=page.url().match(/\/donations\/([0-9a-f-]+)\/edit/)?.[1];
 expect(id).toBeTruthy();
 await expect(page.getByRole('heading',{name:/food safety declarations/i})).toBeVisible();
 expect((await request.get(base+`/donations/${id}/image`,{headers:b})).status()).toBe(404);
 expect((await request.get(base+`/donations/${id}/image`)).status()).toBe(401);
 const ownImage=await request.get(base+`/donations/${id}/image`,{headers:a});
 expect(ownImage.status()).toBe(200);expect(ownImage.headers()['content-type']).toContain('image/png');

 const dates=await page.evaluate(()=>{
  const fmt=(hours:number)=>{
   const d=new Date(Date.now()+hours*3600000);
   return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}T${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  };
  return {prepared:fmt(-1),deadline:fmt(48),start:fmt(2),end:fmt(4)};
 });
 await page.getByLabel(/preparation date/i).fill(dates.prepared.slice(0,10));
 await page.getByLabel(/preparation time/i).fill(dates.prepared.slice(11));
 await page.getByLabel(/safe-use deadline/i).fill(dates.deadline);
 await page.getByLabel(/storage details/i).fill('Refrigerated since preparation');
 await page.getByLabel(/I confirm the preparation/i).check();
 await page.getByRole('button',{name:'Save & continue →'}).click();
 await expect(page.getByRole('heading',{name:/pickup information/i})).toBeVisible();
 await page.getByLabel(/pickup location name/i).fill('Main entrance');
 await page.getByLabel(/^city/i).fill('Islamabad');
 await page.getByLabel(/address or landmark/i).fill('Building 1, Street 2, Islamabad');
 await page.getByLabel(/pickup start/i).fill(dates.start);
 await page.getByLabel(/pickup end/i).fill(dates.end);
 await page.getByLabel(/contact person/i).fill('Coordinator');
 await page.getByLabel(/contact phone/i).fill('+923001234567');
 await page.getByLabel(/collection instructions/i).fill('Call on arrival');
 await page.getByRole('button',{name:'Review draft →'}).click();
 await expect(page.getByRole('heading',{name:/review your saved donation/i})).toBeVisible();
 const before=await request.get(base+`/donations/${id}/publication-check`,{headers:a});
 expect((await before.json()).data).toMatchObject({status:'DRAFT',readyToPublish:true,matchingEligible:false});
 await page.goto('/workspace/donor');
 await expect(page.getByText('Total donations').locator('..')).toContainText('1');
 await expect(page.getByRole('link',{name:'Continue this draft'})).toBeVisible();
 await expect(page.getByText('Donation created')).toBeVisible();
 await page.goto(`/donations/${id}/edit`);
 await page.getByRole('button',{name:'4. Review'}).click();
 await expect(page.getByRole('button',{name:'Publish donation'})).toBeEnabled();

 // Explicit backend authorization checks with a separate donor.
 for(const url of [`/donations/${id}/details`,`/donations/${id}/passport`,`/donations/${id}`]){
  expect((await request.get(base+url,{headers:b})).status()).toBe(404);
 }
 expect((await request.post(base+`/donations/${id}/cancel`,{headers:b,data:{reason:'Other donor'}})).status()).toBe(404);
 expect((await request.patch(base+`/donations/${id}/food-details`,{headers:b,data:{foodName:'Wrongful edit',foodCategory:'COOKED_MEALS',description:null,quantity:4,unit:'PORTIONS',dietaryType:'VEGETARIAN',dietaryDetails:null,allergens:[],allergenDisclosure:'NONE_KNOWN'}})).status()).toBe(404);
 expect((await request.post(base+`/donations/${id}/publish`,{headers:b,data:{}})).status()).toBe(404);
 expect((await request.patch(base+'/profiles/me',{headers:a,data:{role:'ADMIN'}})).status()).toBe(400);
 expect((await request.post(base+`/donations/${id}/publish`,{headers:a,data:{status:'COMPLETED'}})).status()).toBe(400);
 expect((await request.post(base+`/donations/${id}/recipient-confirmation`,{headers:a,data:{quantity:99}})).status()).toBe(404);
 expect((await request.post(base+`/donations/${id}/publish`,{data:{}})).status()).toBe(401);

 await page.getByRole('button',{name:'Publish donation'}).click();
 await expect(page.getByRole('heading',{name:'Donation published'})).toBeVisible();
 const check=await request.get(base+`/donations/${id}/publication-check`,{headers:a});
 expect((await check.json()).data).toMatchObject({status:'AVAILABLE',readyToPublish:false,matchingEligible:true});
 expect((await request.post(base+`/donations/${id}/publish`,{headers:a,data:{}})).status()).toBe(409);
 expect((await request.patch(base+`/donations/${id}/food-details`,{headers:a,data:{status:'DRAFT'}})).status()).not.toBe(200);
 await page.goto('/workspace/donor');
 await expect(page.getByText('Available donations').locator('..')).toContainText('1');
 await expect(page.getByText('Donation published')).toBeVisible();
 await page.goto('/donations');
 await expect(page.getByText('Acceptance Rice Meals')).toBeVisible();
 await page.getByRole('link',{name:'View details'}).click();
 await expect(page.getByText('Acceptance Rice Meals')).toBeVisible();
 await page.getByRole('button',{name:'View Food Safety Passport'}).click();
 const passport=page.getByRole('region',{name:'Food Safety Passport'});
 await expect(passport.getByText('Acceptance Rice Meals',{exact:false})).toBeVisible();
 await expect(passport.getByText('Wheat',{exact:false})).toBeVisible();
 await expect(passport.getByText(/not government certification/i)).toBeVisible();
 const snapshot=await request.get(base+`/donations/${id}/passport`,{headers:a});
 expect(snapshot.status()).toBe(200);
 const old=(await snapshot.json()).data.snapshot;
 const details=await request.get(base+`/donations/${id}/details`,{headers:a});
 expect((await details.json()).data).toMatchObject({passportAvailable:true,allocations:{available:false},delivery:{available:false}});
 expect((await snapshot.json()).data.traceability).toMatchObject({pickupConfirmation:null,deliveryConfirmation:null,recipientConfirmation:null});
 await page.getByRole('button',{name:'Request cancellation'}).click();
 await page.getByLabel('Cancellation reason').fill('Donor cannot complete planned pickup');
 await page.getByRole('button',{name:'Confirm cancellation'}).click();
 await expect(page.getByText(/Donation cancelled\. Cancellation and history/i)).toBeVisible();
 const cancelled=await request.get(base+`/donations/${id}/passport`,{headers:a});
 expect((await cancelled.json()).data.snapshot).toEqual(old);
 expect((await cancelled.json()).data.traceability.events.map((e:{type:string})=>e.type)).toEqual(['PUBLISHED','CANCELLED']);
 expect((await request.post(base+`/donations/${id}/cancel`,{headers:a,data:{reason:'Again'}})).status()).toBe(409);
 await page.goto('/workspace/donor');
 await expect(page.getByText('Available donations').locator('..')).toContainText('0');
 await page.getByRole('button',{name:/logout/i}).click();
 await page.goto('/donations');
 await expect(page).toHaveURL(/\/login/);
});

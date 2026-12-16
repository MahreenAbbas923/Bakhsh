import {expect,test} from '@playwright/test';
import {randomUUID} from 'node:crypto';

test('verified donor publishes a complete draft from the review screen and matching eligibility updates',async({page,request})=>{
 test.skip(!process.env.ADMIN_BOOTSTRAP_EMAIL||!process.env.ADMIN_BOOTSTRAP_PASSWORD,'Needs ephemeral CI administrator for approval');
 const base='http://127.0.0.1:5000/api';
 const email=`published-${randomUUID()}@example.invalid`,password='Strong-Publish-Wizard1!';
 const register=await request.post(base+'/auth/register',{data:{
  email,fullName:'Publication Browser Donor',phone:'+923001234567',
  password,confirmPassword:password,role:'DONOR',donorKind:'INDIVIDUAL',
 }});
 expect(register.status()).toBe(201);
 const donorLogin=await request.post(base+'/auth/login',{data:{email,password}});
 expect(donorLogin.status()).toBe(200);
 const donorToken=(await donorLogin.json()).data.accessToken as string;
 const donorHeaders={Authorization:`Bearer ${donorToken}`};
 const verification=await request.post(base+'/verifications/me',{headers:donorHeaders,data:{supportingText:'Food handling and donor identity for publication review'}});
 expect(verification.status()).toBe(201);
 const verificationId=(await verification.json()).data.id as string;
 const adminLogin=await request.post(base+'/auth/login',{data:{
  email:process.env.ADMIN_BOOTSTRAP_EMAIL,password:process.env.ADMIN_BOOTSTRAP_PASSWORD,
 }});
 expect(adminLogin.status()).toBe(200);
 const adminToken=(await adminLogin.json()).data.accessToken as string;
 const approve=await request.post(base+`/admin/verifications/${verificationId}/decision`,{
  headers:{Authorization:`Bearer ${adminToken}`},
  data:{decision:'APPROVED',notes:'Reviewed and approved test donor identity'},
 });
 expect(approve.status()).toBe(200);
 const food=await request.post(base+'/donations/drafts',{headers:donorHeaders,data:{
  foodName:'Fresh vegetable meals',foodCategory:'COOKED_MEALS',description:'Food stored in sealed containers',
  quantity:12,unit:'PORTIONS',dietaryType:'VEGETARIAN',dietaryDetails:null,
  allergens:[],allergenDisclosure:'NONE_KNOWN',
 }});
 expect(food.status()).toBe(201);
 const id=(await food.json()).data.id as string;
 const at=(hours:number)=>new Date(Date.now()+hours*3600000).toISOString().replace('Z','+00:00');
 const safety=await request.patch(base+`/donations/${id}/food-safety`,{headers:donorHeaders,data:{
  preparedAt:at(-1),safeUseBy:at(48),storageCondition:'REFRIGERATED',
  storageDetails:'Donor declared refrigerated storage',packagingCondition:'SEALED',
  packagingDetails:null,handlingConfirmed:true,
 }});
 expect(safety.status()).toBe(200);
 const pickup=await request.patch(base+`/donations/${id}/pickup`,{headers:donorHeaders,data:{
  pickupLocation:'Main entrance',city:'Islamabad',address:'Building 1, Street 2, Islamabad',
  pickupStartAt:at(2),pickupEndAt:at(4),contactPerson:'Donation coordinator',
  contactPhone:'+923001234567',instructions:'Call on arrival',
 }});
 expect(pickup.status()).toBe(200);
 const initial=await request.get(base+`/donations/${id}/publication-check`,{headers:donorHeaders});
 expect(initial.status()).toBe(200);
 expect((await initial.json()).data.readyToPublish).toBe(true);
 await page.goto('/login');
 await page.getByLabel(/email address/i).fill(email);
 await page.getByLabel(/^password/i).fill(password);
 await page.getByRole('button',{name:/sign in/i}).click();
 await expect(page).toHaveURL(/\/account/);
 await page.goto(`/donations/${id}/edit`);
 await expect(page.getByRole('button',{name:'4. Review'})).toBeEnabled();
 await page.getByRole('button',{name:'4. Review'}).click();
 const publish=page.getByRole('button',{name:'Publish donation'});
 await expect(publish).toBeEnabled();
 await publish.click();
 await expect(page.getByRole('heading',{name:'Donation published'})).toBeVisible();
 const check=await request.get(base+`/donations/${id}/publication-check`,{headers:donorHeaders});
 expect(check.status()).toBe(200);
 expect((await check.json()).data).toMatchObject({status:'AVAILABLE',matchingEligible:true,readyToPublish:false});
 const repeat=await request.post(base+`/donations/${id}/publish`,{headers:donorHeaders,data:{}});
 expect(repeat.status()).toBe(409);
 await page.getByRole('link',{name:'Go to donor dashboard'}).click();
 await expect(page.getByText('Available donations').locator('..')).toContainText('1');
});

import {test,expect} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const run=!!process.env.CI&&!!process.env.ADMIN_BOOTSTRAP_EMAIL;
test.describe('Phase 4 real-browser acceptance',()=>{
 test.skip(!run,'Requires CI PostgreSQL and controlled admin bootstrap');
 test.describe.configure({mode:'serial'});
 const unique=randomUUID();
 const password='Secure-Phase4-Browser1!';
 const emailFor=(role:string)=>`browser-${role.toLowerCase()}-${unique}@example.invalid`;
 async function completeCommon(page:import('@playwright/test').Page,role:'DONOR'|'NGO'|'VOLUNTEER'){
  await page.goto('/register');
  await page.getByLabel(/full name/i).fill('Browser Verification User');
  await page.getByLabel(/email address/i).fill(emailFor(role));
  await page.getByLabel(/phone number/i).fill('+923001234567');
  await page.getByLabel(/account type/i).selectOption(role);
  await page.getByLabel(/^password/i).fill(password);
  await page.getByLabel(/confirm password/i).fill(password);
  await page.getByRole('button',{name:/continue/i}).click();
 }
 async function login(page:import('@playwright/test').Page,email:string,pass=password){
  await page.goto('/login');
  await page.getByLabel(/email address/i).fill(email);
  await page.getByLabel(/^password/i).fill(pass);
  await page.getByRole('button',{name:/sign in/i}).click();
  await expect(page).toHaveURL(/\/account/);
 }
 async function logout(page:import('@playwright/test').Page){
  await page.getByRole('button',{name:/logout/i}).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto('/account');
  await expect(page).toHaveURL(/\/login/);
 }
 test('A: donor registration, profile, verification and logout',async({page})=>{
  await completeCommon(page,'DONOR');
  await page.getByRole('button',{name:/create account/i}).click();
  await expect(page.getByRole('heading',{name:/welcome to bakhsh/i})).toBeVisible();
  await login(page,emailFor('DONOR'));
  await page.goto('/profile/donor');
  await expect(page.getByText(/donor type/i)).toBeVisible();
  await page.getByLabel(/^city$/i).fill('Islamabad');
  await page.getByRole('button',{name:/save profile/i}).click();
  await expect(page.getByText('Profile updated successfully.')).toBeVisible();
  await page.goto('/verification/submit');
  await page.getByLabel(/supporting information/i).fill('Individual donor verification with valid identification details');
  await page.getByRole('button',{name:/submit verification/i}).click();
  await expect(page.getByText(/verification submitted/i)).toBeVisible();
  await logout(page);
 });
 test('B: NGO organization registration, profile, verification status and logout',async({page})=>{
  await completeCommon(page,'NGO');
  await page.getByLabel(/organization name/i).fill('Browser Food NGO');
  await page.getByLabel(/contact person/i).fill('Browser Contact');
  await page.getByLabel(/organization phone/i).fill('+923001234567');
  await page.getByLabel(/^address/i).fill('Sector F Test Road');
  await page.getByLabel(/^city/i).fill('Islamabad');
  await page.getByRole('button',{name:/review details/i}).click();
  await page.getByRole('button',{name:/create account/i}).click();
  await expect(page.getByRole('heading',{name:/welcome to bakhsh/i})).toBeVisible();
  await login(page,emailFor('NGO'));
  await page.goto('/profile/ngo');
  await expect(page.getByLabel('Organization name')).toHaveValue('Browser Food NGO');
  await page.getByLabel('Organization city').fill('Rawalpindi');
  await page.getByRole('button',{name:/save profile/i}).click();
  await expect(page.getByText('Profile updated successfully.')).toBeVisible();
  await page.goto('/verification/submit');
  await page.getByLabel(/supporting information/i).fill('NGO registration and receiving organization documentation');
  await page.getByRole('button',{name:/submit verification/i}).click();
  await page.goto('/verification/status');
  await expect(page.getByText('PENDING',{exact:true})).toBeVisible();
  await logout(page);
 });
 test('C: volunteer registration, profile, verification and forbidden review',async({page})=>{
  await completeCommon(page,'VOLUNTEER');
  await page.getByRole('button',{name:/create account/i}).click();
  await expect(page.getByRole('heading',{name:/welcome to bakhsh/i})).toBeVisible();
  await login(page,emailFor('VOLUNTEER'));
  await page.goto('/profile/volunteer');
  await page.getByLabel(/availability/i).selectOption('yes');
  await page.getByRole('button',{name:/save profile/i}).click();
  await expect(page.getByText('Profile updated successfully.')).toBeVisible();
  await page.goto('/verification/submit');
  await page.getByLabel(/supporting information/i).fill('Volunteer identity and transport details confirmed');
  await page.getByRole('button',{name:/submit verification/i}).click();
  await page.goto('/admin/verifications');
  await expect(page).toHaveURL(/\/account/);
  await logout(page);
 });
 test('D: bootstrapped administrator views and approves verification',async({page})=>{
  await login(page,process.env.ADMIN_BOOTSTRAP_EMAIL!,process.env.ADMIN_BOOTSTRAP_PASSWORD!);
  await page.goto('/admin/verifications');
  await expect(page.getByRole('heading',{name:/verification reviews/i})).toBeVisible();
  const reviews=page.getByRole('link',{name:/review submission/i});
  await expect(reviews.first()).toBeVisible();
  await reviews.first().click();
  await expect(page.getByRole('heading',{name:/review submission/i})).toBeVisible();
  await page.getByRole('combobox',{name:'Decision',exact:true}).selectOption('APPROVED');
  await page.getByLabel('Decision reason').fill('Administrator checked supplied documents');
  await page.getByRole('button',{name:/record decision/i}).click();
  await expect(page.getByText('Decision saved with an audit record.')).toBeVisible();
  await expect(page.getByText('Administrator checked supplied documents')).toBeVisible();
  await logout(page);
 });
 test('E: local reset URL is single-use and changes the login password',async({page})=>{
  await page.goto('/forgot-password');
  await page.getByLabel(/email address/i).fill(emailFor('DONOR'));
  await page.getByRole('button',{name:/request password reset/i}).click();
  await expect(page.getByText(/reset instructions are available/i)).toBeVisible();
  const file=join(process.cwd(),'backend','.local','password-reset-link.json');
  await expect.poll(async()=>{
   try{const v=JSON.parse(await readFile(file,'utf8')) as {email:string};return v.email;}catch{return '';}
  }).toBe(emailFor('DONOR'));
  const data=JSON.parse(await readFile(file,'utf8')) as {url:string};
  const token=new URL(data.url).searchParams.get('token');
  expect(token).toMatch(/^[a-f0-9]{64}$/);
  await page.goto(`/reset-password?token=${token}`);
  await page.getByLabel(/new password/i).first().fill('Replacement-Phase4-Browser2!');
  await page.getByLabel(/confirm new password/i).fill('Replacement-Phase4-Browser2!');
  await page.getByRole('button',{name:/reset password/i}).click();
  await expect(page.getByText(/password was updated/i)).toBeVisible();
  await page.goto(`/reset-password?token=${token}`);
  await page.getByLabel(/new password/i).first().fill('Another-Phase4-Browser3!');
  await page.getByLabel(/confirm new password/i).fill('Another-Phase4-Browser3!');
  await page.getByRole('button',{name:/reset password/i}).click();
  await expect(page.getByRole('alert')).toContainText(/invalid or expired reset/i);
  await page.goto('/login');
  await page.getByLabel(/email address/i).fill(emailFor('DONOR'));
  await page.getByLabel(/^password/i).fill(password);
  await page.getByRole('button',{name:/sign in/i}).click();
  await expect(page.getByRole('alert')).toContainText(/invalid email or password/i);
  await login(page,emailFor('DONOR'),'Replacement-Phase4-Browser2!');
  await logout(page);
 });
});

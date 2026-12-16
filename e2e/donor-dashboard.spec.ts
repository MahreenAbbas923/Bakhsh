import {test,expect} from '@playwright/test';
import {randomUUID} from 'node:crypto';

test('donor dashboard shows database-backed empty state and remains private after logout',async({page})=>{
 const email=`donor-dashboard-${randomUUID()}@example.invalid`,password='Phase5-DonorTest1!';
 await page.goto('/register');
 await page.getByLabel(/full name/i).fill('Dashboard Browser Donor');
 await page.getByLabel(/email address/i).fill(email);
 await page.getByLabel(/phone number/i).fill('+923001234567');
 await page.getByLabel(/^password/i).fill(password);
 await page.getByLabel(/confirm password/i).fill(password);
 await page.getByRole('button',{name:/continue/i}).click();
 await page.getByRole('button',{name:/create account/i}).click();
 await expect(page.getByRole('heading',{name:/welcome to bakhsh/i})).toBeVisible();
 await page.goto('/login');
 await page.getByLabel(/email address/i).fill(email);
 await page.getByLabel(/^password/i).fill(password);
 await page.getByRole('button',{name:/sign in/i}).click();
 await expect(page).toHaveURL(/\/account/);
 await page.goto('/workspace/donor');
 await expect(page.getByRole('heading',{name:/your impact/i})).toBeVisible();
 await expect(page.getByText('No donations recorded yet')).toBeVisible();
 await expect(page.getByText('Total donations').locator('..')).toContainText('0');
 await expect(page.getByText('Available donations').locator('..')).toContainText('0');
 await page.getByRole('button',{name:/logout/i}).click();
 await expect(page).toHaveURL(/\/login/);
 await page.goto('/workspace/donor');
 await expect(page).toHaveURL(/\/login/);
});

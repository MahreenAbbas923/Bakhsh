import {test,expect} from '@playwright/test';
test('landing page presents mission and process',async({page})=>{
  await page.goto('/');
  await expect(page.getByRole('heading',{name:/a little extra/i})).toBeVisible();
  await expect(page.getByRole('heading',{name:/one simple act/i})).toBeVisible();
});
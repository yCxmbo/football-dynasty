import { expect, test } from '@playwright/test';
import { axe, goTo, setLanguage, startCareer } from './helpers';
test('player profile shows market value with reasons; passes axe', async ({ page }) => {
  await setLanguage(page); await startCareer(page); await goTo(page, 's');
  await page.locator('.fd-table tbody tr').first().click();
  await expect(page.getByRole('region', { name: 'Market value' })).toBeVisible();
  await axe(page);
});

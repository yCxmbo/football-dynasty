import { expect, test } from '@playwright/test';
import { setLanguage, startCareer, watch } from './helpers';

test('start a career, then come back to it', async ({ page }) => {
  const w = watch(page);
  await setLanguage(page);
  await startCareer(page);
  await expect(page.getByText(/Good (morning|afternoon|evening)/)).toBeVisible();
  // the autosave lands, then a reload goes straight back to the career (the returning player's path)
  await page.waitForFunction(() => (localStorage.getItem('football-dynasty:careers') ?? '[]').length > 2, null, { timeout: 30_000 });
  await page.reload();
  await expect(page.getByText(/Good (morning|afternoon|evening)/)).toBeVisible({ timeout: 60_000 });
  await w.assertClean();
});

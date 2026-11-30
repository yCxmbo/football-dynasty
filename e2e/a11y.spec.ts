import { test } from '@playwright/test';
import { axe, goTo, isPhone, setLanguage, startCareer, watch } from './helpers';

test('the main screens pass an automated accessibility check', async ({ page }, info) => {
  const w = watch(page);
  await setLanguage(page);
  await startCareer(page);
  await axe(page);
  for (const key of ['s', 't', 'n', 'i', 'l']) { await goTo(page, key); await axe(page); }
  if (!isPhone(info)) { await page.locator('.fd-sidebar .fd-nav', { hasText: 'Settings' }).click(); await page.waitForTimeout(400); await axe(page); }
  await w.assertClean();
});

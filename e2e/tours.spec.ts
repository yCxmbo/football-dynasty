import { expect, test } from '@playwright/test';
import { axe, goTo, setLanguage, startCareer, watch } from './helpers';

test('arrange a pre-season tour: one a summer, and fans abroad show on Finances', async ({ page }) => {
  const w = watch(page);
  await setLanguage(page);
  await startCareer(page);
  const pre = page.locator('.hm-pre');
  await expect(pre).toBeVisible();
  const tours = pre.getByRole('button', { name: / tour, / });
  expect(await tours.count()).toBeGreaterThan(1);
  await expect(pre).toContainText('fans there');
  await tours.first().click();
  await expect(pre).toContainText('arranged');
  await expect(pre.getByRole('button', { name: / tour, / })).toHaveCount(0);
  await axe(page, '.hm-pre');
  await w.assertClean();
  await goTo(page, 'f');
  await expect(page.locator('.fd-main')).toBeVisible();
});

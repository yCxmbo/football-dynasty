import { expect, test } from '@playwright/test';
import { goTo, setLanguage, startCareer, watch } from './helpers';

test('sim four weeks: results, messages, and a stop for anything that needs you', async ({ page }) => {
  const w = watch(page);
  await setLanguage(page);
  await startCareer(page);
  await page.getByRole('button', { name: 'Sim', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Sim four weeks' }).click();
  await expect(page.locator('.sim-overlay')).toHaveCount(0, { timeout: 120_000 });
  await goTo(page, 'i');
  expect(await page.locator('.fd-msg').count()).toBeGreaterThan(3);
  // a sim that stopped early says why
  const stopped = page.getByText(/The sim stopped early/);
  if (await stopped.count()) await expect(stopped).toBeVisible();
  await goTo(page, 'f');
  await expect(page.locator('.fd-main')).toContainText(/\d+–\d+/);
  await w.assertClean();
});

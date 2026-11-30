import { expect, test } from '@playwright/test';
import { axe, goTo, setLanguage, startCareer, watch } from './helpers';

test('rotation advice on Tactics: shown, explained, and applied with the keyboard', async ({ page }) => {
  const w = watch(page);
  await setLanguage(page);
  await startCareer(page);
  // a busy few weeks, so some players are tired
  await page.getByRole('button', { name: 'Sim', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Sim four weeks' }).click();
  await expect(page.locator('.sim-overlay')).toHaveCount(0, { timeout: 120_000 });
  await goTo(page, 't');
  const card = page.locator('.rot');
  await expect(card).toBeVisible();
  await axe(page, '.rot');
  const swaps = card.getByRole('button', { name: 'Swap' });
  const n = await swaps.count();
  if (n) {
    await swaps.first().focus();
    await page.keyboard.press('Enter');
    await expect(card.getByRole('button', { name: 'Swap' })).toHaveCount(n - 1);
  } else {
    await expect(card).toContainText('fresh enough');
  }
  await w.assertClean();
});

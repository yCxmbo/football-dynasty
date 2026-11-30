import { expect, test } from '@playwright/test';
import { axe, isPhone, primary, setLanguage, startCareer, watch } from './helpers';

test('a drawn knockout tie goes to a shootout you take by keyboard', async ({ page }, info) => {
  test.skip(isPhone(info), 'keyboard play is a desktop check');
  const w = watch(page);
  await setLanguage(page, 'en', { 'fd-e2e': '1' });
  await startCareer(page);
  const talk = page.locator('[role=dialog][aria-label="Team talk"]');
  for (let i = 0; i < 20 && !(await talk.count()); i++) { await primary(page).click(); await page.waitForTimeout(400); }
  await expect(talk).toBeVisible();
  await page.keyboard.press('Enter');
  await page.keyboard.press('p');
  // make it a level knockout tie in added time
  await page.evaluate(() => (window as unknown as { __fdE2E: { patchLive: (fn: (lm: { knockout: boolean; score: number[]; minute: number; added?: number }) => void) => void } }).__fdE2E.patchLive((lm) => { lm.knockout = true; lm.score = [1, 1]; lm.minute = 95; lm.added = 5; }));
  await page.keyboard.press('4');
  const panel = page.locator('.so');
  await expect(panel).toBeVisible({ timeout: 15_000 });
  await expect(panel).toContainText('Your order');
  await axe(page, '.so');
  // take the kicks: ours by keyboard (place it), theirs when asked
  for (let i = 0; i < 30 && !(await panel.getByText('win on penalties.').count()); i++) {
    const ours = panel.getByRole('button', { name: 'Place it' });
    const theirs = panel.getByRole('button', { name: 'Their kick' });
    if (await ours.count()) { await ours.focus(); await page.keyboard.press('Enter'); }
    else if (await theirs.count()) { await theirs.focus(); await page.keyboard.press('Enter'); }
    await page.waitForTimeout(150);
  }
  await expect(panel).toContainText('win on penalties.');
  await expect(panel.locator('[role=status]')).toContainText(/\d+–\d+/);
  await w.assertClean();
});

import { expect, test } from '@playwright/test';
import { setLanguage, startCareer, watch } from './helpers';

test('quick match: any two clubs, played to the end, and the career is untouched', async ({ page }) => {
  const w = watch(page);
  await setLanguage(page);
  await startCareer(page);
  const date = await page.locator('.fd-topbar, header').first().innerText();
  const more = page.getByRole('button', { name: 'More', exact: true });
  if (await more.isVisible()) await more.click();
  await page.getByRole('button', { name: 'Settings', exact: true }).first().click();
  await page.getByRole('button', { name: 'Quick match' }).click();
  await page.getByRole('button', { name: 'Kick off' }).click();
  // Space must not move the career on during a quick match
  await page.locator('body').press(' ');
  const talk = page.getByRole('button', { name: 'Say nothing' });
  for (let i = 0; i < 3; i++) {
    if (await talk.count()) await talk.click();
    const sim = page.getByRole('button', { name: /Sim to end/i });
    if (await sim.count()) await sim.first().click();
    await page.waitForTimeout(300);
  }
  await page.getByRole('button', { name: 'Continue' }).last().click();
  await expect(page.locator('.qm-result')).toBeVisible();
  await expect(page.locator('.qm-score')).toContainText(/\d+–\d+/);
  // the xG chart reads point by point from the keyboard
  const chart = page.locator('.ma .chart-nav').first();
  await chart.focus();
  await chart.press('Home');
  await expect(chart.locator('[aria-live]')).toContainText('Minute 0:');
  await chart.press('Shift+ArrowRight');
  await expect(chart.locator('[aria-live]')).toContainText('Minute 10:');
  await chart.press('Escape');
  await expect(chart.locator('[aria-live]')).toHaveText('');
  await page.getByRole('button', { name: 'Leave' }).first().click();
  await expect(page.locator('.fd-main')).toBeVisible();
  expect(await page.locator('.fd-topbar, header').first().innerText()).toBe(date);
  await w.assertClean();
});

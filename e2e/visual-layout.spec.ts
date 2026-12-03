import { expect, test, type Page } from '@playwright/test';
import { goTo, setLanguage, watch } from './helpers';

/** Check the viewport itself, not intentionally scrollable data tables. */
async function fitsViewport(page: Page, label: string) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, label + ' horizontal page overflow').toBeLessThanOrEqual(1);
}

test('redesigned career, dashboard, player, tactics and recruitment layouts fit the viewport', async ({ page }, info) => {
  const w = watch(page);
  await setLanguage(page);
  await page.goto('/');
  await expect(page.locator('.ng__hero')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Import a save file…' })).toBeVisible();
  await expect(page.locator('.ng__launch-club')).toBeVisible();
  await fitsViewport(page, 'career launcher');
  await page.screenshot({ path: info.outputPath('career-launcher.png') });
  await page.getByRole('button', { name: 'Start career', exact: true }).click();
  await expect(page.locator('.hm-hero')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.hm-hero__fixture')).toBeVisible();
  await fitsViewport(page, 'dashboard');
  await page.screenshot({ path: info.outputPath('dashboard.png') });

  await goTo(page, 's');
  await page.locator('.sq-table .sq-row').first().click();
  await expect(page.locator('.player-overview__season')).toBeVisible();
  await expect(page.locator('.player-radar')).toBeVisible();
  await fitsViewport(page, 'player profile');
  await page.screenshot({ path: info.outputPath('player-profile.png') });

  await goTo(page, 't');
  await expect(page.locator('.tb__pitch .tb__slot')).toHaveCount(11);
  await expect(page.locator('.tb__fitness').first()).toBeVisible();
  await page.locator('.tb__slot').first().click();
  await expect(page.locator('.tb__role')).toBeVisible();
  await fitsViewport(page, 'tactics');
  await page.screenshot({ path: info.outputPath('tactics.png') });

  await goTo(page, 'r');
  await expect(page.locator('.recruit-metrics')).toBeVisible();
  await expect(page.locator('.recruit-filters')).toBeVisible();
  await fitsViewport(page, 'transfers');
  await page.screenshot({ path: info.outputPath('transfers.png') });
  const offer = page.getByRole('button', { name: 'Offer', exact: true }).filter({ visible: true }).first();
  await expect(offer).toBeEnabled();
  await offer.click();
  await expect(page.locator('.offer-workspace')).toBeVisible();
  await expect(page.locator('.offer-workspace .fd-metric-card')).toHaveCount(6);
  await expect(page.locator('.offer-workspace')).toContainText('Outstanding installments');
  await expect(page.locator('.offer-workspace')).toContainText('Full scouting required');
  await fitsViewport(page, 'negotiation workspace');
  await page.screenshot({ path: info.outputPath('negotiation-workspace.png') });
  await goTo(page, 'r');
  await page.getByRole('button', { name: 'Shortlist and scouting' }).click();
  await expect(page.locator('.recruit-metrics .hm-stat')).toHaveCount(4);
  await fitsViewport(page, 'scouting');
  await page.screenshot({ path: info.outputPath('scouting.png') });
  await w.assertClean();
});

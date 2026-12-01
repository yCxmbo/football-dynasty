import { expect, test } from '@playwright/test';
import { setLanguage, startCareer, watch } from './helpers';

test('sync folder: the career is written there, and can be opened from it again', async ({ page }) => {
  const w = watch(page);
  // the browser's private file system stands in for a folder a cloud drive syncs
  await page.addInitScript(() => { (window as unknown as { showDirectoryPicker: () => Promise<unknown> }).showDirectoryPicker = () => navigator.storage.getDirectory(); });
  await setLanguage(page);
  await startCareer(page);
  const club = (await page.locator('.fd-topbar, header').first().innerText()).split('\n').find((l) => /[A-Za-z]{3}/.test(l) && !/FOOTBALL DYNASTY/i.test(l)) ?? '';
  const more = page.getByRole('button', { name: 'More', exact: true });
  if (await more.isVisible()) await more.click();
  await page.getByRole('button', { name: 'Settings', exact: true }).first().click();
  await page.getByRole('button', { name: 'Choose a sync folder…' }).click();
  await expect(page.locator('.sync')).toContainText('as you play', { timeout: 10_000 });
  await expect(page.locator('.sync tbody tr')).toHaveCount(1, { timeout: 10_000 });
  await expect(page.locator('.sync')).toContainText('Up to date');
  // "another device": the career is gone from this one, but the folder still has it
  page.once('dialog', (d) => void d.accept());
  await page.locator('.careers').getByRole('button', { name: 'Delete' }).first().click();
  await expect(page.locator('.ng')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('.sync')).toContainText('not on this device yet', { timeout: 10_000 });
  await page.locator('.sync').getByRole('button', { name: 'Open' }).click();
  await expect(page.locator('.fd-main')).toBeVisible({ timeout: 30_000 });
  if (club) await expect(page.locator('.fd-topbar, header').first()).toContainText(new RegExp(club.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
  await w.assertClean();
});

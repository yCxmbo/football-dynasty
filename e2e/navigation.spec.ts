import { expect, test } from '@playwright/test';
import { goTo, setLanguage, startCareer, watch } from './helpers';

test('navigation: Back only after going into something, search from anywhere, and the inbox read in one go', async ({ page }) => {
  const w = watch(page);
  await setLanguage(page);
  await startCareer(page);
  // a screen opened from the menu has no Back link; a player opened from it does, named after where you were
  await goTo(page, 's');
  await expect(page.locator('.nav-back')).toHaveCount(0);
  const name = (await page.locator('.fd-main table tbody tr').first().locator('td').nth(1).innerText()).split('\n')[0].trim();
  await page.locator('.fd-main table tbody tr').first().click();
  await expect(page.locator('.nav-back')).toContainText('Back to Squad');
  // search: / opens it, Esc closes it; it finds screens and players
  await page.locator('body').press('/');
  const box = page.getByPlaceholder('Search screens, players, clubs…');
  await expect(box).toBeFocused();
  await box.press('Escape');
  await expect(page.getByPlaceholder('Search screens, players, clubs…')).toHaveCount(0);
  await page.keyboard.press('Control+k');
  await expect(page.getByPlaceholder('Search screens, players, clubs…')).toBeFocused();
  await page.keyboard.type('finances');
  await page.keyboard.press('Enter');
  await expect(page.locator('.fd-main h1').first()).toContainText(/Finances/i);
  await page.keyboard.press('Control+k');
  await expect(page.getByPlaceholder('Search screens, players, clubs…')).toBeFocused();
  await page.keyboard.type(name.split(' ').slice(-1)[0]);
  await expect(page.locator('#pal-list [role=option]').first()).toContainText(name.split(' ').slice(-1)[0]);
  await page.keyboard.press('Enter');
  await expect(page.locator('.fd-main')).toContainText(name.split(' ').slice(-1)[0].toUpperCase().slice(0, 3), { ignoreCase: true });
  // the inbox, all read at once
  await goTo(page, 'i');
  const markAll = page.getByRole('button', { name: 'Mark all as read' });
  if (await markAll.count()) { await markAll.click(); await expect(page.locator('.pg-sub').first()).toContainText('0 unread'); }
  await w.assertClean();
});

import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { isPhone, setLanguage, startCareer, watch } from './helpers';

test('export a save file (compressed) and import it again as a new career', async ({ page }, info) => {
  test.skip(isPhone(info), 'the sidebar is a desktop check');
  const w = watch(page);
  await setLanguage(page);
  await startCareer(page);
  const settings = () => page.locator('.fd-sidebar .fd-nav', { hasText: 'Settings' }).click();
  await settings();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export save file' }).click()]);
  const path = await dl.path();
  const text = readFileSync(path!, 'utf8');
  expect(text.startsWith('fdz1:')).toBe(true);
  expect(text.length).toBeLessThan(4_000_000);
  await page.locator('input[type=file][accept*=".fdsave"]').setInputFiles(path!);
  await expect(page.locator('.fd-main')).toBeVisible({ timeout: 60_000 });
  await settings();
  await expect(page.getByText('London Gunners').first()).toBeVisible();
  await w.assertClean();
});

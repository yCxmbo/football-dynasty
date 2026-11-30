import { execSync } from 'node:child_process';
import { expect, test } from '@playwright/test';
import { isPhone, setLanguage, startCareer, watch } from './helpers';

test.use({ serviceWorkers: 'allow' });

test('a new version: the notice appears, and Reload saves and switches to it', async ({ page }, info) => {
  test.skip(isPhone(info), 'once is enough');
  test.setTimeout(300_000);
  const w = watch(page);
  await setLanguage(page);
  await startCareer(page);
  await page.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration())?.active, null, { timeout: 60_000 });
  const before = await page.evaluate(async () => (await caches.keys()).join());
  // a new build (the worker carries a new build id), then the page checks for it
  execSync('npx vite build', { stdio: 'ignore' });
  await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration())!.update(); });
  const banner = page.locator('.upd');
  await expect(banner).toBeVisible({ timeout: 60_000 });
  await expect(banner).toContainText('A new version of the game is ready');
  await banner.getByRole('button', { name: 'Reload' }).click();
  await page.waitForLoadState('load');
  await expect(page.getByText(/Good (morning|afternoon|evening)/)).toBeVisible({ timeout: 60_000 });
  await page.waitForFunction((b) => caches.keys().then((k) => k.join() !== b), before, { timeout: 30_000 });
  await expect(page.locator('.upd')).toHaveCount(0);
  await w.assertClean();
});

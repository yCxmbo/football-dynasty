import { expect, test } from '@playwright/test';
import { axe, goTo, isPhone, setLanguage, startCareer, watch } from './helpers';

test('the main screens pass an automated accessibility check', async ({ page }, info) => {
  const w = watch(page);
  await setLanguage(page);
  await startCareer(page);
  await axe(page);
  for (const key of ['s', 't', 'n', 'i', 'l', 'r']) {
    await goTo(page, key);
    if (key === 't') {
      // The scrollable substitutes list must remain keyboard-accessible
      // even when no pitch player has been selected and its rows are disabled.
      const bench = page.getByRole('region', { name: 'Substitutes', exact: true });
      await expect(bench).toHaveAttribute('tabindex', '0');
      await expect(bench.locator('button').first()).toBeDisabled();
      await bench.focus();
      await expect(bench).toBeFocused();
    }
    await axe(page);
  }
  if (!isPhone(info)) { await page.locator('.fd-sidebar .fd-nav', { hasText: 'Settings' }).click(); await page.waitForTimeout(400); await axe(page); }
  await w.assertClean();
});

test('player comparison search supports keyboard selection and dismissal', async ({ page }, info) => {
  test.skip(isPhone(info), 'keyboard interaction check');
  const w = watch(page);
  await setLanguage(page);
  await startCareer(page);
  await goTo(page, 's');
  await page.locator('.sq-table .sq-row').first().click();
  await page.getByRole('button', { name: 'Compare', exact: true }).click();
  const picker = page.locator('.sp-grid input').first();
  await expect(picker).toBeVisible();
  const name = await picker.getAttribute('placeholder');
  await picker.fill(name!.slice(0, 3));
  const result = page.locator('.st-result').first();
  await expect(result).toBeVisible();
  await picker.press('ArrowDown');
  await expect(result).toBeFocused();
  await result.press('Escape');
  await expect(picker).toBeFocused();
  await expect(result).toHaveCount(0);
  await picker.fill(name!.slice(0, 3));
  await expect(result).toBeVisible();
  await picker.press('ArrowDown');
  await result.press('Enter');
  await expect(picker).toBeFocused();
  await expect(page.locator('.st-compare')).toBeVisible();
  await w.assertClean();
});

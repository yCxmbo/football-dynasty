import { expect, test } from '@playwright/test';
import { axe, goTo, setLanguage, startCareer, watch } from './helpers';

test('Squad → Registration: the Premier League list, checked against its rules, editable in the window', async ({ page }) => {
  const w = watch(page);
  await setLanguage(page);
  await startCareer(page);
  await goTo(page, 's');
  await page.getByRole('tab', { name: 'Registration' }).click();
  const card = page.locator('.reg').first();
  await expect(card).toContainText('Premier League squad rules');
  await expect(card).toContainText('8 places kept for locally trained players');
  await expect(card.locator('.reg__count').first()).toContainText('Registered players');
  // take one player off and put him back, by keyboard
  const box = card.locator('input[type=checkbox]').first();
  await box.focus();
  await page.keyboard.press('Space');
  await expect(box).not.toBeChecked();
  await expect(page.locator('[role=status]').filter({ hasText: 'registered' })).toHaveCount(1);
  await page.keyboard.press('Space');
  await expect(box).toBeChecked();
  await axe(page, '.reg');
  await w.assertClean();
});

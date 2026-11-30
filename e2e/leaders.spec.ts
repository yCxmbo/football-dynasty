import { expect, test } from '@playwright/test';
import { axe, goTo, setLanguage, startCareer, watch } from './helpers';

test('pick a captain and vice-captains on Squad → Dynamics', async ({ page }) => {
  const w = watch(page);
  await setLanguage(page);
  await startCareer(page);
  await goTo(page, 's');
  await page.getByRole('tab', { name: 'Dynamics' }).click();
  const card = page.locator('.ldr');
  await expect(card).toBeVisible();
  await card.getByLabel('Vice-captain 1').selectOption({ index: 1 });
  await expect(card.locator('[role=status]')).toContainText('Vice-captains:');
  await card.getByLabel('Vice-captain 2').selectOption({ index: 2 });
  await expect(card.locator('[role=status]')).toContainText(' and ');
  await axe(page, '.ldr');
  await w.assertClean();
});

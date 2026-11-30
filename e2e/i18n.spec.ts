import { expect, test } from '@playwright/test';
import { goTo, setLanguage, startCareer, watch } from './helpers';

test('in Spanish: screens, messages and match reports', async ({ page }) => {
  const w = watch(page);
  await setLanguage(page, 'es');
  await startCareer(page, 'Empezar carrera');
  await page.getByRole('button', { name: 'Simular', exact: true }).click();
  await page.getByRole('menuitem', { name: /cuatro semanas/i }).click();
  await expect(page.locator('.sim-overlay')).toHaveCount(0, { timeout: 120_000 });
  await goTo(page, 'i');
  const subjects = (await page.locator('.fd-msg__subject').allInnerTexts()).join(' | ');
  expect(subjects).not.toMatch(/Fans celebrate|Frustration after|press conference|Bid for/);
  expect(subjects).toMatch(/Rueda de prensa|La afición|Frustración|Oferta|Reparto/);
  await w.assertClean();
});

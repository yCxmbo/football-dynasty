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
  expect(subjects).toMatch(/Mercado|Ventana|Fichajes|Rueda de prensa|La afición|Frustración|Oferta|Reparto|traspasos|contratos/i);
  await w.assertClean();
});

for (const [lang, start, sim, week, inbox] of [
  ['fr', 'Commencer la carrière', 'Simuler', /une semaine/i, /Conférence de presse|supporters|Frustration|Offre|Match nul|Les supporters|mercato|transfert|contrat/i],
  ['de', 'Karriere starten', 'Simulieren', /eine woche/i, /Pressekonferenz|Fans|Frust|Angebot|Punkteteilung|Transfer|Vertrag/i],
] as const) {
  test(`in ${lang === 'fr' ? 'French' : 'German'}: screens fit, messages translated`, async ({ page }) => {
    const w = watch(page);
    await setLanguage(page, lang);
    await startCareer(page, start);
    for (const key of ['s', 't', 'n', 'r']) { await goTo(page, key); await w.assertClean(); }
    // league table headings are translated too (no English P/W/D/L/Pts)
    await goTo(page, 'l');
    const heads = await page.locator('.fd-table--league th').first().locator('xpath=..').locator('th').allInnerTexts();
    expect(heads.map((x) => x.trim())).not.toContain('W');
    expect(heads.map((x) => x.trim())).not.toContain('Pts');
    await goTo(page, 'h');
    await page.getByRole('button', { name: sim, exact: true }).click();
    await page.getByRole('menuitem', { name: week }).click();
    await expect(page.locator('.sim-overlay')).toHaveCount(0, { timeout: 120_000 });
    await goTo(page, 'i');
    const subjects = (await page.locator('.fd-msg__subject').allInnerTexts()).join(' | ');
    expect(subjects).not.toMatch(/Fans celebrate|Frustration after|press conference|Bid for/);
    expect(subjects).toMatch(inbox);
    await w.assertClean();
  });
}

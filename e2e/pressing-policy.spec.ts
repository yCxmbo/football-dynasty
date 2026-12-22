import { expect, test } from '@playwright/test';
import { goTo, setLanguage, startCareer, watch } from './helpers';

test('saved tactical pressing controls persist across tactic switches',async ({page})=>{
  const w=watch(page);
  await setLanguage(page);
  await startCareer(page);
  await goTo(page,'t');
  const panel=page.locator('.pressing-policy-section');
  await panel.getByRole('button',{name:/Pressing trigger/}).click();
  await panel.getByRole('button',{name:/Tired opponents/}).click();
  await expect(panel.getByRole('button',{name:/Pressing trigger/})).toContainText('Tired opponents');
  await page.getByRole('button',{name:'Duplicate',exact:true}).click();
  await expect(panel.getByRole('button',{name:/Pressing trigger/})).toContainText('Tired opponents');
  await panel.getByRole('button',{name:'Reset pressing policy'}).click();
  await expect(panel.getByRole('button',{name:/Pressing trigger/})).toContainText('None');
  await page.locator('.tactical-plan').first().click();
  await expect(panel.getByRole('button',{name:/Pressing trigger/})).toContainText('Tired opponents');
  await w.assertClean();
});

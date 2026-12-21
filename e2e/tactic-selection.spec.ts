import { expect, test } from '@playwright/test';
import { goTo, setLanguage, startCareer, watch } from './helpers';

test('saved tactics remember independent preferred benches',async ({page})=>{
  const w=watch(page);
  await setLanguage(page);
  await startCareer(page);
  await goTo(page,'t');
  const bench=page.getByRole('group',{name:'Preferred substitutes'});
  const option=bench.getByRole('checkbox').first();
  await option.check();
  await expect(bench.getByRole('checkbox',{checked:true})).toHaveCount(1);
  await page.getByRole('button',{name:'Duplicate',exact:true}).click();
  await expect(bench.getByRole('checkbox',{checked:true})).toHaveCount(1);
  await page.getByRole('button',{name:'Automatic bench',exact:true}).click();
  await expect(bench.getByRole('checkbox',{checked:true})).toHaveCount(0);
  await page.locator('.tactical-plan').first().click();
  await expect(bench.getByRole('checkbox',{checked:true})).toHaveCount(1);
  await page.locator('.tactical-plan').last().click();
  await expect(bench.getByRole('checkbox',{checked:true})).toHaveCount(0);
  await w.assertClean();
});

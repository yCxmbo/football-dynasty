import { expect, test } from '@playwright/test';
import { goTo, setLanguage, startCareer, watch } from './helpers';

test('phase-specific role edits leave the base tactic unchanged and can be reset',async ({page})=>{
  const w=watch(page);
  await setLanguage(page);
  await startCareer(page);
  await goTo(page,'t');
  const board=page.locator('.tb');
  const striker=board.locator('.tb__slot[aria-label^="ST:"]').first();
  const before=await striker.locator('.fd-slot__pos').innerText();
  await board.getByRole('tab',{name:/In possession/}).click();
  await striker.click();
  await board.locator('.tb__role .tactical-select__trigger').click();
  await board.locator('.tactical-select__menu').getByRole('button',{name:/Target forward/}).click();
  await expect(board.locator('.tactical-phase-state')).toContainText('Independent phase roles');
  await expect(striker.locator('.fd-slot__pos')).toContainText('TF-');
  await board.getByRole('tab',{name:/Base ·/}).click();
  await expect(striker.locator('.fd-slot__pos')).toHaveText(before);
  await board.getByRole('tab',{name:/In possession/}).click();
  await expect(striker.locator('.fd-slot__pos')).toContainText('TF-');
  await board.getByRole('button',{name:'Reset phase roles'}).click();
  await expect(board.locator('.tactical-phase-state')).toContainText('Inherited role preview');
  await expect(board.getByRole('button',{name:'Reset phase roles'})).toHaveCount(0);
  await w.assertClean();
});

import { expect, test } from '@playwright/test';
import { axe, goTo, isPhone, setLanguage, startCareer, watch } from './helpers';

test('custom formation editor supports positioning, history, validation and saving',async ({page},info)=>{
  const w=watch(page);
  await setLanguage(page);
  await startCareer(page);
  await goTo(page,'t');
  await page.getByRole('button',{name:'Create custom formation',exact:true}).click();
  const editor=page.locator('.formation-designer');
  const pitch=editor.getByRole('group',{name:'Formation editor pitch'});
  const marker=pitch.locator('.formation-designer__marker').nth(1);
  const initial=await marker.getAttribute('style');
  await editor.getByLabel('Formation name').fill('Custom press');
  await editor.getByLabel('Snap to 5% grid').check();
  await pitch.scrollIntoViewIfNeeded();
  const rect=(await pitch.boundingBox())!;
  if(isPhone(info)){
    await marker.tap();
    await pitch.tap({position:{x:rect.width*.21,y:rect.height*.11}});
  }else{
    const m=(await marker.boundingBox())!;
    await page.mouse.move(m.x+m.width/2,m.y+m.height/2);
    await page.mouse.down();
    await page.mouse.move(rect.x+rect.width*.21,rect.y+rect.height*.11,{steps:10});
    await page.mouse.up();
  }
  await expect(marker).toHaveAttribute('style',/left: 20%; top: 10%/);
  const undo=editor.getByRole('button',{name:'Undo',exact:true});
  const redo=editor.getByRole('button',{name:'Redo',exact:true});
  await undo.click();
  await expect(marker).toHaveAttribute('style',initial!);
  await redo.click();
  await expect(marker).toHaveAttribute('style',/left: 20%; top: 10%/);
  await marker.press('ArrowRight');
  await expect(marker).toHaveAttribute('style',/left: 21%; top: 10%/);
  // Selecting the fixed goalkeeper must not move it.
  await expect(pitch.locator('.formation-designer__marker').first()).toBeDisabled();
  await axe(page);
  await editor.getByRole('button',{name:'Save & use formation'}).click();
  await expect(page.locator('.tb__toolbar')).toContainText('Custom press');
  await expect(page.locator('.tb__pitch .tb__slot')).toHaveCount(11);
  await w.assertClean();
});

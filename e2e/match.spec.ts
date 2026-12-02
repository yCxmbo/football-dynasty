import { expect, test } from '@playwright/test';
import { axe, isPhone, primary, setLanguage, startCareer, watch, expectHome } from './helpers';

/** Presses Space (or Play match) until today's match starts and the team talk opens. */
async function toKickOff(page: import('@playwright/test').Page) {
  const talk = page.locator('[role=dialog][aria-label="Team talk"]');
  for (let i = 0; i < 20 && !(await talk.count()); i++) { await primary(page).click(); await page.waitForTimeout(400); }
  await expect(talk).toBeVisible();
  return talk;
}

test('a live match with the keyboard alone, in the text-first view', async ({ page }, info) => {
  test.skip(isPhone(info), 'keyboard play is a desktop check');
  const w = watch(page);
  await setLanguage(page, 'en', { 'fd-textmatch': 'on' });
  await startCareer(page);
  await toKickOff(page);
  // focus is inside the team talk: pick the first answer with the keyboard
  expect(await page.evaluate(() => !!document.activeElement?.closest('[role=dialog]'))).toBe(true);
  await page.keyboard.press('Enter');
  await page.keyboard.press('4');
  await page.waitForTimeout(2500);
  await page.keyboard.press('p');
  await page.keyboard.press('k');
  await expect(page.locator('.tm__summary')).toContainText(/Shots \d+–\d+/);
  await axe(page);
  await page.keyboard.press('u');
  await expect(page.locator('.sub-backdrop')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.sub-backdrop')).toHaveCount(0);
  expect(await page.evaluate(() => document.activeElement?.textContent ?? '')).toMatch(/^Live match/);
  await page.keyboard.press('4');
  // half time talk, then full time
  await expect(page.locator('.asst')).toBeVisible(); // the assistant's card
  let advised = false;
  for (let i = 0; i < 90 && (await page.locator('.tm__min').innerText()) !== 'Full time'; i++) {
    if (await page.locator('[role=dialog][aria-label="Team talk"]').count()) await page.keyboard.press('Enter');
    // a suggestion: pause, take it with the A key, play on
    if (!advised && await page.locator('.asst').getByRole('button', { name: /Do it/ }).count()) {
      await page.keyboard.press('p');
      if (await page.locator('.asst').getByRole('button', { name: /Do it/ }).count()) {
        await page.keyboard.press('a');
        await expect(page.locator('.asst [role=status]')).toContainText(/Done|Two opposition|All \d+ substitutions/);
        advised = true;
      }
      await page.keyboard.press('4');
    }
    await page.waitForTimeout(1000);
  }
  await expect(page.locator('.tm__min')).toHaveText('Full time');
  const cont = page.locator('.fd-main').getByRole('button', { name: 'Continue', exact: true });
  await cont.focus();
  await page.keyboard.press('Enter');
  await expectHome(page);
  await w.assertClean();
});

test('a live match on a phone: talk, sim to the end, continue', async ({ page }, info) => {
  test.skip(!isPhone(info), 'phone layout check');
  const w = watch(page);
  await setLanguage(page);
  await startCareer(page);
  const talk = await toKickOff(page);
  await talk.getByRole('button').first().click();
  await expect(page.locator('.match-center__score')).toBeVisible();
  await expect(page.locator('.match-center__crests img')).toHaveCount(2);
  await expect(page.locator('.match-center__controls')).toBeVisible();
  await expect(page.locator('.mp__pitch')).toBeVisible();
  await w.assertClean();
  await page.screenshot({ path: info.outputPath('live-match.png') });
  await page.getByRole('button', { name: /Sim to (the )?end/i }).first().click();
  await page.locator('.fd-main').getByRole('button', { name: 'Continue', exact: true }).click();
  await expectHome(page);
  await w.assertClean();
});

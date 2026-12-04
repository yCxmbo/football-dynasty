import { expect, test, type Page } from '@playwright/test';
import { axe, goTo, isPhone, primary, setLanguage, startCareer, watch } from './helpers';

async function openSettings(page: Page, phone: boolean) {
  if (!phone) { await page.locator('.fd-sidebar .fd-nav', { hasText: 'Settings' }).click(); return; }
  await page.getByRole('button', { name: /More/ }).first().click();
  await page.locator('.sheet').getByText('Settings', { exact: true }).click();
}
/** Ends the turn (simming today's match if there is one) and starts the next manager's. */
async function endTurn(page: Page) {
  if (/Play match/.test(await primary(page).innerText())) {
    await page.getByRole('button', { name: 'Sim', exact: true }).click();
    await page.getByRole('menuitem', { name: /sim this match/i }).click();
  } else await primary(page).click();
  const over = page.locator('.hs-over');
  await expect(over).toBeVisible();
  return over;
}

test('two managers: add one, pass the device, and do a deal', async ({ page }, info) => {
  const w = watch(page);
  await setLanguage(page);
  await startCareer(page);
  await openSettings(page, isPhone(info));
  const add = page.locator('.hs-add');
  await add.getByPlaceholder('Name').fill('Ben');
  await add.locator('select').selectOption({ index: 3 });
  await add.getByRole('button', { name: 'Add manager' }).click();
  await expect(page.locator('.st__row', { hasText: 'Second manager' })).toContainText('Ben manages');
  await goTo(page, 'h');
  let over = await endTurn(page);
  await expect(over).toContainText("Ben's turn");
  await axe(page, '.hs-over');
  await over.getByRole('button', { name: 'Start my turn' }).click();
  if (isPhone(info)) { await w.assertClean(); return; }
  // Ben notes one of his players; the first manager bids for him
  await goTo(page, 's');
  const row = page.locator('.fd-main table tbody tr').filter({ hasNot: page.locator('.fd-tag', { hasText: /Loan/ }) }).nth(4);
  const target = (await row.locator('.sq-name strong').innerText()).trim();
  expect(target).not.toBe('');
  over = await endTurn(page);
  await over.getByRole('button', { name: 'Start my turn' }).click();
  await goTo(page, 'r');
  // A named target may exceed the default budget-based asking-price filter.
  // Search broadly, then negotiate an affordable fee with the other human manager.
  await page.getByRole('textbox', { name: 'Maximum asking price' }).fill('1000000000');
  await page.getByRole('textbox', { name: 'Player name' }).fill(target.split(' ').slice(-1)[0]);
  const player = page.locator('.recruit-player').filter({ hasText: target }).first();
  await expect(player).toBeVisible({ timeout: 15000 });
  await player.click();
  const deal = page.locator('.md-deal');
  await deal.locator('input[type="number"]').fill('0.1');
  await deal.getByRole('button', { name: 'Send offer' }).click();
  await expect(page.locator('.md-deal [role=status]')).toContainText('Offer sent');
  over = await endTurn(page);
  await over.getByRole('button', { name: 'Start my turn' }).click();
  await goTo(page, 'i');
  await page.locator('.fd-msg', { hasText: 'bids' }).first().click();
  await page.getByRole('button', { name: /^Accept/ }).first().click();
  await expect(page.locator('.fd-msg__subject').first()).toContainText(`${target} leaves for`);
  await w.assertClean();
});

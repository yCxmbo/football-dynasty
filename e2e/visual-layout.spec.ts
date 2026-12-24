import { expect, test, type Page } from '@playwright/test';
import { goTo, setLanguage, watch } from './helpers';

/** Check the viewport itself, not intentionally scrollable data tables. */
async function fitsViewport(page: Page, label: string) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, label + ' horizontal page overflow').toBeLessThanOrEqual(1);
}

test('redesigned career, dashboard, player, tactics and recruitment layouts fit the viewport', async ({ page }, info) => {
  const w = watch(page);
  await setLanguage(page);
  await page.goto('/');
  await expect(page.locator('.ng__hero')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Import a save file…' })).toBeVisible();
  await expect(page.locator('.ng__launch-club')).toBeVisible();
  await fitsViewport(page, 'career launcher');
  await page.screenshot({ path: info.outputPath('career-launcher.png') });
  await page.getByRole('button', { name: 'Start career', exact: true }).click();
  await expect(page.locator('.hm-hero')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.hm-hero__fixture')).toBeVisible();
  await fitsViewport(page, 'dashboard');
  await page.screenshot({ path: info.outputPath('dashboard.png') });

  await goTo(page, 's');
  await page.locator('.sq-table .sq-row').first().click();
  await expect(page.locator('.player-overview__season')).toBeVisible();
  await expect(page.locator('.player-radar')).toBeVisible();
  await fitsViewport(page, 'player profile');
  await page.screenshot({ path: info.outputPath('player-profile.png') });

  await goTo(page, 't');
  await expect(page.locator('.tb__pitch .tb__slot')).toHaveCount(11);
  await expect(page.locator('.tb__fitness').first()).toBeVisible();
  await page.locator('.tb__slot').first().click();
  await expect(page.locator('.tb__role')).toBeVisible();
  await fitsViewport(page, 'tactics');
  await page.screenshot({ path: info.outputPath('tactics.png') });

  await goTo(page, 'r');
  await expect(page.locator('.recruit-metrics')).toBeVisible();
  await expect(page.locator('.recruit-filters')).toBeVisible();
  await fitsViewport(page, 'transfers');
  await page.screenshot({ path: info.outputPath('transfers.png') });
  await page.locator('.recruit-player').first().click();
  const evaluation=page.getByRole('region',{name:'Scout evaluation',exact:true});
  await expect(evaluation).toBeVisible();
  await expect(evaluation).toContainText('Recruitment suitability');
  await fitsViewport(page, 'scout evaluation');
  await goTo(page,'r');
  const offer = page.getByRole('button', { name: 'Offer', exact: true }).filter({ visible: true }).first();
  await expect(offer).toBeEnabled();
  await offer.click();
  await expect(page.locator('.offer-workspace')).toBeVisible();
  await expect(page.locator('.offer-workspace .fd-metric-card')).toHaveCount(6);
  await expect(page.locator('.offer-workspace')).toContainText('Outstanding installments');
  await expect(page.locator('.offer-workspace')).toContainText('Full scouting required');
  await fitsViewport(page, 'negotiation workspace');
  await page.screenshot({ path: info.outputPath('negotiation-workspace.png') });
  await goTo(page, 'r');
  await page.getByRole('button', { name: 'Shortlist and scouting' }).click();
  // Scope the overview and analysis metrics separately: each section has its own cards.
  const scoutingOverview = page.locator('.recruit-metrics').filter({ hasText: 'Your transfer list' });
  await expect(scoutingOverview.locator('.hm-stat')).toHaveCount(4);
  const recruitmentAnalysis = page.getByRole('region', { name: 'Recruitment analysis', exact: true });
  await expect(recruitmentAnalysis.locator('.recruit-metrics .hm-stat')).toHaveCount(3);
  await expect(recruitmentAnalysis).toContainText('Urgent positions');
  await expect(recruitmentAnalysis).toContainText('Positions needing depth');
  await expect(recruitmentAnalysis).toContainText('Players at risk of leaving');
  await expect(recruitmentAnalysis.getByRole('table')).toBeVisible();
  await expect(recruitmentAnalysis.getByRole('columnheader', { name: 'Secure depth' })).toBeVisible();
  const meeting = page.getByRole('region', { name: 'Recruitment meeting', exact: true });
  await expect(meeting).toBeVisible();
  await expect(meeting.getByRole('columnheader', { name: /In two seasons/ })).toBeVisible();
  await expect(meeting.getByRole('heading', { name: /Meeting agenda/ })).toBeVisible();
  await expect(meeting.getByRole('heading', { name: /Projected departures/ })).toBeVisible();
  const coverage = page.getByRole('region', { name: 'Scouting coverage and budget' });
  await expect(coverage).toBeVisible();
  await expect(coverage.getByRole('button', { name: 'Apply coverage' })).toBeVisible();
  await expect(coverage).toContainText('Unrestricted legacy scouting');
  const observations = page.getByRole('region', { name: 'Individual match scouting' });
  await expect(observations).toBeVisible();
  await expect(observations.getByRole('button', { name: 'Start observation' })).toBeVisible();
  await expect(observations.getByRole('heading', { name: 'Observation reports' })).toBeVisible();
  await fitsViewport(page, 'scouting');
  await page.screenshot({ path: info.outputPath('scouting.png') });
  await recruitmentAnalysis.getByRole('button',{name:'Staff',exact:true}).click();
  const coaching=page.getByRole('region',{name:'Coaching responsibilities',exact:true});
  await expect(coaching).toBeVisible();
  await coaching.getByRole('button',{name:'Enable coaching plan'}).click();
  await expect(coaching.getByRole('heading',{name:'Coaching workload'})).toBeVisible();
  await expect(coaching.getByRole('button',{name:'Recommend assignments'})).toBeVisible();
  const development=page.getByRole('region',{name:'Staff development and qualifications',exact:true});
  await expect(development).toBeVisible();
  await expect(development.getByRole('button',{name:'Enroll on course'})).toBeVisible();
  await expect(development.getByRole('heading',{name:'Course history'})).toBeVisible();
  await fitsViewport(page,'coaching responsibilities');
  await page.screenshot({path:info.outputPath('coaching-responsibilities.png')});
  await w.assertClean();
});

import { renewIndependentSquads } from './independent-squad-renewal';
import { plannedRetirements } from './retirement-plans';
import { archiveRetiredPlayer } from './retired-player-archive';
import { settleIndependentDevelopment } from './independent-player-development';
import { closeIndependentFinancialLedgers } from './independent-financial-ledgers';
import { seasonFinances } from './finance';
import { settleIndependentPlayerStats } from './independent-player-stats';
import type { GameState } from './types';
import { returnLoans } from './loans';
import { expireContracts } from './transfers';
import { archiveDomesticCups } from './domestic-cup-archive';
import { planDomesticSuperCup } from './domestic-super-cup';
import { createRng } from './rng';
import { reindexTvRounds } from './calendar-tv-reindex';
import { leagueTableOf, leaguesOf, setupDomesticLeagueFixtures, setupDomesticCupFixtures, makeCalendar } from './competitions';
import { planCountryRollover, applyCountrySportingOutcomes } from './country-rollover';
import { markIndependentDomesticCompletion, advanceIndependentDomesticYear } from './domestic-lifecycle';
import { planDomesticCalendarReplacement } from './domestic-calendar-replacement';

/** Experimental transaction: return a new state only when every sporting
 * transition succeeds. Never install this in live careers until other
 * matchday-indexed systems and country cup/qualification rollover are adapted. */
export function prepareAtomicDomesticRollover(s: GameState, country: string, options: { includeCups?: boolean; settleContracts?: boolean; settleFinances?: boolean; settleDevelopment?: boolean; renewSquads?: boolean } = {}): GameState | undefined {
  const plan = planCountryRollover(s, country);
  if (!plan || (s.countrySportingOutcomes?.[country]?.year ?? -1) >= plan.year) return undefined;
  const leagues = new Set(leaguesOf(s, country).map(l => l.id));
  const scope = new Set([...leagues, ...Object.values(s.comps)
    .filter(c => c.leagueId && leagues.has(c.leagueId) && (c.kind === 'title' || c.kind === 'playoff')).map(c => c.id)]);
  const cups = new Set(options.includeCups ? Object.values(s.comps).filter(c => c.country === country && (c.kind === 'cup' || c.kind === 'super')).map(c => c.id) : []);
  for (const id of cups) scope.add(id);
  // A full isolated copy is intentional for this experimental transaction.
  const draft: GameState = structuredClone(s);
  for (const id of leagues) {
    if (!markIndependentDomesticCompletion(draft, id) && draft.independentDomesticSeasons?.[id]?.finalizedYear !== plan.year) return undefined;
  }
  // Compute budgets from the completed tables before changing membership.
  // Only domestic prizes in the closing scope are paid here; continental
  // prizes require a separate competition-specific settlement.
  if (options.settleFinances) {
    const tables = Object.fromEntries([...leagues].map(id => [id, leagueTableOf(draft, id)]));
    seasonFinances(draft, tables, plan.outcomes.moves, { year: plan.year, cupIds: cups });
  }
  if (!applyCountrySportingOutcomes(draft, country)) return undefined;
  if (cups.size) {
    // A Super Cup may have been scheduled without entrants in the first year.
    const completed = new Set([...cups].filter(id => draft.comps[id].kind === 'cup' || draft.fixtures.some(f => f.comp === id) || draft.cups[id]));
    if (completed.size && !archiveDomesticCups(draft, completed, plan.year)) return undefined;
    for (const id of cups) if (draft.comps[id].kind === 'super') {
      const qualification = planDomesticSuperCup(draft, country, plan.year);
      if (!qualification || qualification.competitionId !== id) return undefined;
      draft.qualified[id] = qualification.entrants;
    }
  }
  const originalWeeks = draft.leagueWeeks;
  const replacement = makeCalendar(draft, plan.year + 1, { experimentalDomestic: true })
    .flatMap(slot => slot.entries.filter(e => scope.has(e.comp)).map(e => ({ ...e, date: slot.date })));
  draft.leagueWeeks = originalWeeks;
  const calendar = planDomesticCalendarReplacement(draft, scope, replacement);
  if (!calendar) return undefined;
  const tvRounds = reindexTvRounds(draft, calendar.calendar, scope);
  // Settle while the old season's fixtures and finalized ledgers remain
  // available, especially for appearance-based loan purchase obligations.
  if (options.settleDevelopment && !settleIndependentDevelopment(draft, country, plan.year)) return undefined;
  if (options.settleContracts) {
    returnLoans(draft, id => plan.outcomes.moves[id]?.dir === 'relegated', country);
  }
  // Archive announced retirees while their original season is still active,
  // before an expiring contract can release them into the free-agent pool.
  if (options.renewSquads) {
    for (const p of plannedRetirements(draft, country, plan.year)) {
      if (!archiveRetiredPlayer(draft, p.id)) return undefined;
    }
  }
  if (options.settleContracts) {
    expireContracts(draft, country);
  }
  if (options.settleFinances && !closeIndependentFinancialLedgers(draft, country, plan.year)) return undefined;
  settleIndependentPlayerStats(draft, country, plan.year);
  Object.assign(draft, calendar);
  if (tvRounds) draft.tvRounds = tvRounds;
  for (const id of scope) {
    delete draft.cups[id];
    delete draft.groups[id];
  }
  setupDomesticLeagueFixtures(draft, leagues);
  if (cups.size) {
    const rng = createRng(draft.rngState);
    try {
      setupDomesticCupFixtures(draft, rng, cups);
    } catch (error) {
      if (error instanceof RangeError) return undefined;
      throw error;
    }
    draft.rngState = rng.state();
  }
  for (const id of leagues) if (!advanceIndependentDomesticYear(draft, id)) return undefined;
  if (options.renewSquads) {
    if (!draft.today) draft.today = s.today ?? s.calendar[Math.min(s.matchday, s.calendar.length) - 1]?.date;
    if (!renewIndependentSquads(draft, country, plan.year + 1)) return undefined;
  }
  return draft;
}

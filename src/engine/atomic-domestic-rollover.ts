import type { GameState } from './types';
import { reindexTvRounds } from './calendar-tv-reindex';
import { leaguesOf, setupDomesticLeagueFixtures, makeCalendar } from './competitions';
import { planCountryRollover, applyCountrySportingOutcomes } from './country-rollover';
import { markIndependentDomesticCompletion, advanceIndependentDomesticYear } from './domestic-lifecycle';
import { planDomesticCalendarReplacement } from './domestic-calendar-replacement';

/** Experimental transaction: return a new state only when every sporting
 * transition succeeds. Never install this in live careers until other
 * matchday-indexed systems and country cup/qualification rollover are adapted. */
export function prepareAtomicDomesticRollover(s: GameState, country: string): GameState | undefined {
  const plan = planCountryRollover(s, country);
  if (!plan || (s.countrySportingOutcomes?.[country]?.year ?? -1) >= plan.year) return undefined;
  const leagues = new Set(leaguesOf(s, country).map(l => l.id));
  const scope = new Set([...leagues, ...Object.values(s.comps)
    .filter(c => c.leagueId && leagues.has(c.leagueId) && (c.kind === 'title' || c.kind === 'playoff')).map(c => c.id)]);
  // A full isolated copy is intentional for this experimental transaction.
  const draft: GameState = structuredClone(s);
  for (const id of leagues) {
    if (!markIndependentDomesticCompletion(draft, id) && draft.independentDomesticSeasons?.[id]?.finalizedYear !== plan.year) return undefined;
  }
  if (!applyCountrySportingOutcomes(draft, country)) return undefined;
  const originalWeeks = draft.leagueWeeks;
  const replacement = makeCalendar(draft, plan.year + 1, { experimentalDomestic: true })
    .flatMap(slot => slot.entries.filter(e => scope.has(e.comp)).map(e => ({ ...e, date: slot.date })));
  draft.leagueWeeks = originalWeeks;
  const calendar = planDomesticCalendarReplacement(draft, scope, replacement);
  if (!calendar) return undefined;
  const tvRounds = reindexTvRounds(draft, calendar.calendar, scope);
  Object.assign(draft, calendar);
  if (tvRounds) draft.tvRounds = tvRounds;
  for (const id of scope) {
    delete draft.cups[id];
    delete draft.groups[id];
  }
  setupDomesticLeagueFixtures(draft, leagues);
  for (const id of leagues) if (!advanceIndependentDomesticYear(draft, id)) return undefined;
  return draft;
}

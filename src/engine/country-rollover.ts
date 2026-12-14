import type { GameState } from './types';
import { leaguesOf, promotionsAndRelegations, resetLeagueCache } from './competitions';
import { domesticSeasonReadiness } from './domestic-progress';
import { independentDomesticYear } from './domestic-lifecycle';

export interface CountryRolloverPlan {
  country: string;
  year: number;
  outcomes: ReturnType<typeof promotionsAndRelegations>;
}

/** Calculate outcomes for one complete football pyramid without applying them.
 * All divisions must belong to the same domestic year and have finished their
 * regular rounds and associated playoffs. This avoids moving clubs between
 * divisions that are still playing. */
export function planCountryRollover(s: GameState, country: string): CountryRolloverPlan | undefined {
  const leagues = leaguesOf(s, country);
  if (!leagues.length) return undefined;
  const year = independentDomesticYear(s, leagues[0].id).year;
  if (!leagues.every(l => independentDomesticYear(s, l.id).year === year && domesticSeasonReadiness(s, l.id).ready)) return undefined;
  return { country, year, outcomes: promotionsAndRelegations(s, country) };
}

/** Apply membership changes only after validating the complete pyramid.
 * Preserve a snapshot of champions and moves before tables change. This
 * experimental operation must precede scoped fixture regeneration. */
export function applyCountrySportingOutcomes(s: GameState, country: string): boolean {
  const plan = planCountryRollover(s, country);
  if (!plan || (s.countrySportingOutcomes?.[country]?.year ?? -1) >= plan.year) return false;
  const ids = new Set(leaguesOf(s, country).map(l => l.id));
  const balance = new Map([...ids].map(id => [id, 0]));
  for (const [clubId, move] of Object.entries(plan.outcomes.moves)) {
    const club = s.clubs[clubId];
    if (!club?.league || !ids.has(club.league) || !ids.has(move.to) || club.league === move.to) return false;
    balance.set(club.league, balance.get(club.league)! - 1);
    balance.set(move.to, balance.get(move.to)! + 1);
  }
  if ([...balance.values()].some(n => n !== 0)) return false;
  for (const [clubId, move] of Object.entries(plan.outcomes.moves)) s.clubs[clubId].league = move.to;
  resetLeagueCache(s);
  (s.countrySportingOutcomes ??= {})[country] = { year: plan.year, ...plan.outcomes };
  return true;
}

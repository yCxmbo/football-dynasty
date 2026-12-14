import type { GameState } from './types';
import { leaguesOf, promotionsAndRelegations } from './competitions';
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

import type { GameState } from './types';

/** ContractEnd is the last contracted season's opening year. For loans,
 * callers evaluating the parent contract should pass the parent club. */
export function contractSeasonYear(s: GameState, clubId: string): number {
  const league = s.clubs[clubId]?.league;
  return (league ? s.independentDomesticSeasons?.[league]?.year : undefined) ?? s.year;
}

/** Independent ledgers advance when the domestic season rolls over, not
 * when the entire calendar ends. Preserve legacy between-season semantics. */
export function newContractEnd(s: GameState, clubId: string, years: number): number {
  const league = s.clubs[clubId]?.league;
  const record = league ? s.independentDomesticSeasons?.[league] : undefined;
  const between = record ? record.finalizedYear === record.year : s.matchday > s.calendar.length;
  return contractSeasonYear(s, clubId) + years - (between ? 0 : 1);
}

import type { GameState } from './types';
import { topLeague } from './competitions';

export interface DomesticSuperCupQualification {
  competitionId: string;
  country: string;
  sourceYear: number;
  year: number;
  entrants: [string, string];
}

/** Use the actual archived champion (including title playoffs), rather than
 * the current table. A double winner faces the highest other league finisher,
 * matching the game's existing Super Cup fallback policy. */
export function planDomesticSuperCup(s: GameState, country: string, sourceYear: number): DomesticSuperCupQualification | undefined {
  if (!Number.isInteger(sourceYear) || sourceYear < 1000 || sourceYear >= 9999) return undefined;
  const id = `sc-${country}`;
  const comp = s.comps[id];
  const league = topLeague(s, country);
  const archive = s.domesticCompetitionArchive?.[country]?.[sourceYear];
  if (!comp || comp.kind !== 'super' || comp.country !== country || !league || archive?.year !== sourceYear) return undefined;
  const champion = archive.champions[league.id];
  const rows = archive.standings[league.id];
  const eligible = (clubId: string) => !!clubId && s.clubs[clubId]?.country === country;
  if (!eligible(champion) || !rows?.some(row => row.clubId === champion)) return undefined;
  const main = s.world.cups.find(c => c.country === country && c.main);
  const cup = main ? s.domesticCupArchive?.[main.id]?.[sourceYear] : undefined;
  if (main && (!cup || cup.year !== sourceYear || cup.country !== country || cup.competitionId !== main.id || !eligible(cup.state.winner ?? ''))) return undefined;
  const winner = cup?.state.winner;
  const opponent = winner && winner !== champion ? winner : [...rows].sort((a, b) => a.pos - b.pos).find(row => row.clubId !== champion && eligible(row.clubId))?.clubId;
  if (!opponent || !eligible(opponent)) return undefined;
  return { competitionId: id, country, sourceYear, year: sourceYear + 1, entrants: [champion, opponent] };
}

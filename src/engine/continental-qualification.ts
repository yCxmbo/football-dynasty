import type { GameState } from './types';
import { topLeague } from './competitions';

export interface ContinentalQualificationPlan {
  sourceYears: Record<string, number>;
  entrants: Record<string, string[]>;
}

/** Allocate continental places in competition rank order from completed
 * domestic archives. Each country can supply a different opening year.
 * Never consult active standings or change an ongoing continental field. */
export function planContinentalQualification(s: GameState, sourceYears: Readonly<Record<string, number>>): ContinentalQualificationPlan | undefined {
  const definitions = [...s.world.continental].sort((a, b) => a.rank - b.rank);
  const countries = new Set(definitions.flatMap(def => Object.entries(def.places).filter(([, n]) => n > 0).map(([country]) => country)));
  if (!countries.size) return undefined;
  const orders = new Map<string, string[]>();
  const winners = new Map<string, string>();
  const years: Record<string, number> = {};
  for (const country of countries) {
    const year = sourceYears[country];
    if (!Number.isInteger(year) || year < 1000 || year > 9999) return undefined;
    const league = topLeague(s, country);
    const archive = s.domesticCompetitionArchive?.[country]?.[year];
    const rows = league && archive?.standings[league.id];
    if (!rows?.length || archive?.year !== year) return undefined;
    const order = [...rows].sort((a, b) => a.pos - b.pos).map(row => row.clubId);
    if (new Set(order).size !== order.length || order.some(id => s.clubs[id]?.country !== country)) return undefined;
    orders.set(country, order);
    years[country] = year;
    const main = s.world.cups.find(c => c.country === country && c.main);
    if (main && definitions.some(def => def.cupWinners && (def.places[country] ?? 0) > 0)) {
      const cup = s.domesticCupArchive?.[main.id]?.[year];
      const winner = cup?.state.winner;
      if (!winner || cup?.year !== year || cup.country !== country || cup.competitionId !== main.id || s.clubs[winner]?.country !== country) return undefined;
      winners.set(country, winner);
    }
  }
  const entrants: Record<string, string[]> = {};
  const taken = new Set<string>();
  for (const def of definitions) {
    const field: string[] = [];
    for (const [country, count] of Object.entries(def.places)) {
      if (!Number.isInteger(count) || count < 0) return undefined;
      if (!count) continue;
      const winner = def.cupWinners ? winners.get(country) : undefined;
      const candidates = [...(winner ? [winner] : []), ...(orders.get(country) ?? [])];
      let added = 0;
      for (const id of candidates) {
        if (added === count) break;
        if (taken.has(id)) continue;
        field.push(id);
        taken.add(id);
        added++;
      }
      if (added !== count) return undefined;
    }
    entrants[def.id] = field;
  }
  return { sourceYears: years, entrants };
}

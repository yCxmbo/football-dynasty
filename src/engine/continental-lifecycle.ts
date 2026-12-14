import type { GameState, ContinentalSeasonRecord } from './types';
import { winnerOf, loserOf } from './competitions';
import type { ContinentalQualificationPlan } from './continental-qualification';

export function continentalSeasonRecord(s: GameState, id: string): ContinentalSeasonRecord {
  if (s.comps[id]?.kind !== 'continental') throw new RangeError('Unknown continental competition');
  return structuredClone(s.independentContinentalSeasons?.[id] ?? { year: s.year });
}

/** Record qualification before fixtures are created. Does not change the active field. */
export function recordContinentalQualification(s: GameState, id: string, year: number, plan: ContinentalQualificationPlan): boolean {
  if (s.comps[id]?.kind !== 'continental' || !Number.isInteger(year) || year < 1000 || year > 9999) return false;
  const existing = s.independentContinentalSeasons?.[id];
  if (existing && (existing.year !== year || existing.qualification || existing.finalizedYear === year)) return false;
  if (s.fixtures.some(f => f.comp === id) || s.cups[id]) return false;
  const entrants = plan.entrants[id];
  if (!entrants?.length || new Set(entrants).size !== entrants.length || entrants.some(club => !s.clubs[club])) return false;
  const def = s.world.continental.find(c => c.id === id);
  if (!def) return false;
  const sourceYears: Record<string, number> = {};
  for (const [country, count] of Object.entries(def.places)) {
    if (count <= 0) continue;
    const source = plan.sourceYears[country];
    if (!Number.isInteger(source) || source < 1000 || source > year) return false;
    sourceYears[country] = source;
  }
  (s.independentContinentalSeasons ??= {})[id] = { year, qualification: { sourceYears, entrants: [...entrants] } };
  return true;
}

/** Require the final and every scheduled round to have been played. */
export function continentalSeasonComplete(s: GameState, id: string): boolean {
  if (s.comps[id]?.kind !== 'continental') return false;
  const cup = s.cups[id];
  if (!cup?.winner || !cup.runnerUp || cup.winner === cup.runnerUp) return false;
  const fixtures = s.fixtures.filter(f => f.comp === id);
  const slots = s.calendar.filter(slot => slot.entries.some(e => e.comp === id));
  if (!slots.length || slots.some(slot => slot.index >= s.matchday || slot.entries.filter(e => e.comp === id).some(e => !fixtures.some(f => f.matchday === slot.index && f.round === e.round)))) return false;
  if (!fixtures.length || fixtures.some(f => !f.result || f.matchday >= s.matchday)) return false;
  const finals = fixtures.filter(f => f.round === 'Final');
  return finals.length === 1 && winnerOf(finals[0]) === cup.winner && loserOf(finals[0]) === cup.runnerUp;
}

export function markContinentalCompletion(s: GameState, id: string): boolean {
  if (s.comps[id]?.kind !== 'continental') return false;
  const record = continentalSeasonRecord(s, id);
  if (record.finalizedYear === record.year || !continentalSeasonComplete(s, id)) return false;
  (s.independentContinentalSeasons ??= {})[id] = { ...record, finalizedYear: record.year };
  return true;
}

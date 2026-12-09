import type { GameState } from './types';

export interface DomesticProgress {
  scheduledRounds: number;
  completedRounds: number;
  remainingFixtures: number;
  complete: boolean;
}

/** Derive progress from the current calendar and results without changing saves.
 * Future split/zone fixtures may not exist yet, so a scheduled round without
 * generated fixtures must not be treated as completed. */
export function domesticProgress(s: Pick<GameState, 'calendar' | 'fixtures' | 'comps'>, leagueId: string): DomesticProgress {
  if (s.comps[leagueId]?.kind !== 'league') throw new RangeError('Unknown domestic league');
  const slots = s.calendar.filter(slot => slot.entries.some(entry => entry.comp === leagueId));
  const fixtures = s.fixtures.filter(f => f.comp === leagueId);
  const bySlot = new Map<number, typeof fixtures>();
  for (const fixture of fixtures) {
    const group = bySlot.get(fixture.matchday) ?? [];
    group.push(fixture);
    bySlot.set(fixture.matchday, group);
  }
  const completedRounds = slots.filter(slot => {
    const group = bySlot.get(slot.index);
    return !!group?.length && group.every(f => !!f.result);
  }).length;
  const remainingFixtures = fixtures.filter(f => !f.result).length;
  return {
    scheduledRounds: slots.length,
    completedRounds,
    remainingFixtures,
    complete: slots.length > 0 && completedRounds === slots.length && remainingFixtures === 0,
  };
}

export interface DomesticSeasonReadiness {
  regularSeasonComplete: boolean;
  pendingPlayoffs: string[];
  ready: boolean;
}

/** A league cannot finalize before its associated title and promotion
 * playoffs have a winner. Unrelated cups do not block domestic completion.
 * This is a read-only readiness check, not a rollover operation. */
export function domesticSeasonReadiness(s: Pick<GameState, 'calendar' | 'fixtures' | 'comps' | 'cups'>, leagueId: string): DomesticSeasonReadiness {
  const regularSeasonComplete = domesticProgress(s, leagueId).complete;
  const pendingPlayoffs = Object.values(s.comps)
    .filter(comp => comp.leagueId === leagueId && (comp.kind === 'title' || comp.kind === 'playoff'))
    .filter(comp => !s.cups[comp.id]?.winner || s.fixtures.some(f => f.comp === comp.id && !f.result))
    .map(comp => comp.id).sort();
  return { regularSeasonComplete, pendingPlayoffs, ready: regularSeasonComplete && pendingPlayoffs.length === 0 };
}

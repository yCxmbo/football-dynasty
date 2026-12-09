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

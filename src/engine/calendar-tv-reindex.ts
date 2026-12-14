import type { GameState, Slot } from './types';

/** Keep TV selections for retained rounds, never carry markers to new seasons
 * with recycled round names or indices. Unknown/stale keys are discarded. */
export function reindexTvRounds(s: Pick<GameState, 'year' | 'calendar' | 'tvRounds'>, calendar: readonly Slot[], removed: ReadonlySet<string>): GameState['tvRounds'] {
  if (!s.tvRounds) return undefined;
  const byDate = new Map(calendar.map(slot => [slot.date, slot]));
  const result: NonNullable<GameState['tvRounds']> = {};
  for (const old of s.calendar) {
    const next = byDate.get(old.date);
    if (!next) continue;
    for (const entry of old.entries) {
      if (removed.has(entry.comp) || !next.entries.some(e => e.comp === entry.comp && e.round === entry.round)) continue;
      const oldKey = `${s.year}:${entry.comp}:${old.index}`;
      if (s.tvRounds[oldKey]) result[`${s.year}:${entry.comp}:${next.index}`] = true;
    }
  }
  return result;
}

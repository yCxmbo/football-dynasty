import { describe, expect, it } from 'vitest';
import { buildCalendarSlots } from './calendar-builder';
import { reindexTvRounds } from './calendar-tv-reindex';

describe('calendar television marker reindexing', () => {
  it('remaps retained rounds and discards replaced rounds even with reused names', () => {
    const anchor = '2026-08-08';
    const calendar = buildCalendarSlots([
      { comp: 'a', round: 'Matchday 1', date: anchor },
      { comp: 'b', round: 'Matchday 1', date: '2026-08-15' },
      { comp: 'b', round: 'Matchday 2', date: '2026-08-22' },
    ], anchor);
    const next = buildCalendarSlots([
      { comp: 'b', round: 'Matchday 1', date: '2026-08-15' },
      { comp: 'b', round: 'Matchday 2', date: '2026-08-22' },
      { comp: 'a', round: 'Matchday 1', date: '2027-08-07' },
    ], anchor);
    const s = { year: 2026, calendar, tvRounds: { '2026:a:1': true, '2026:b:2': true, '2026:unknown:8': true } };
    expect(reindexTvRounds(s, next, new Set(['a']))).toEqual({ '2026:b:1': true });
    expect(s.tvRounds['2026:a:1']).toBe(true);
  });
  it('preserves absent optional markers in legacy saves', () => {
    expect(reindexTvRounds({ year: 2026, calendar: [] }, [], new Set())).toBeUndefined();
  });
});

import { describe, expect, it } from 'vitest';
import { buildCalendarSlots } from './calendar-builder';

describe('absolute calendar builder', () => {
  it('merges independent competition dates into one ordered timeline', () => {
    const slots = buildCalendarSlots([
      { comp: 'eng', round: 'Matchday 1', date: '2026-08-08' },
      { comp: 'usa', round: 'Matchday 1', date: '2026-02-21' },
      { comp: 'bra', round: 'Matchday 1', date: '2026-04-04' },
      { comp: 'cup', round: 'Final', date: '2026-08-08' },
    ], '2026-02-21');
    expect(slots.map(s => [s.index, s.date, s.week])).toEqual([
      [1, '2026-02-21', 1], [2, '2026-04-04', 7], [3, '2026-08-08', 25],
    ]);
    expect(slots[2].entries).toEqual([{ comp: 'eng', round: 'Matchday 1' }, { comp: 'cup', round: 'Final' }]);
  });
  it('preserves existing week zero and midweek semantics', () => {
    const slots = buildCalendarSlots([
      { comp: 'super', round: 'Final', date: '2026-08-01' },
      { comp: 'cup', round: 'Final', date: '2026-08-12' },
    ], '2026-08-08');
    expect(slots.map(s => [s.week, s.day])).toEqual([[0, 'Sat'], [1, 'Wed']]);
  });
  it('rejects ambiguous round assignments and unsupported dates', () => {
    const round = { comp: 'eng', round: 'Matchday 1', date: '2026-08-08' };
    expect(() => buildCalendarSlots([round, { ...round, date: '2026-08-15' }], '2026-08-08')).toThrow(RangeError);
    expect(() => buildCalendarSlots([round, { ...round, round: 'Matchday 2' }], '2026-08-08')).toThrow(RangeError);
    expect(() => buildCalendarSlots([{ ...round, date: '2026-08-10' }], '2026-08-08')).toThrow(RangeError);
  });
});

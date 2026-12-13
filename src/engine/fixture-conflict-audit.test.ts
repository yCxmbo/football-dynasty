import { describe, expect, it } from 'vitest';
import { fixtureConflicts } from './fixture-conflict-audit';

const match = (id: string, date: string, homeId: string, awayId: string, comp: string) => ({ id, date, homeId, awayId, comp });

describe('fixture conflict audit', () => {
  it('detects same-day and short-rest conflicts across competitions without modifying input', () => {
    const fixtures = [
      match('c', '2026-08-10', 'a', 'd', 'continental'),
      match('a', '2026-08-08', 'a', 'b', 'league'),
      match('b', '2026-08-08', 'c', 'a', 'cup'),
    ];
    const before = JSON.stringify(fixtures);
    expect(fixtureConflicts(fixtures).map(c => [c.firstFixtureId, c.secondFixtureId, c.gapDays])).toEqual([
      ['a', 'b', 0], ['a', 'c', 2], ['b', 'c', 2],
    ]);
    expect(JSON.stringify(fixtures)).toBe(before);
  });
  it('allows unrelated clubs and exactly three days of rest', () => {
    expect(fixtureConflicts([
      match('a', '2026-08-08', 'a', 'b', 'league'),
      match('b', '2026-08-08', 'c', 'd', 'cup'),
      match('c', '2026-08-11', 'a', 'e', 'playoff'),
    ])).toEqual([]);
  });
  it('accounts for televised fixture shifts', () => {
    const first = { ...match('a', '2026-08-08', 'a', 'b', 'league'), tv: { day: 'Mon' as const, time: '20:00', shift: 2 } };
    const second = match('b', '2026-08-12', 'a', 'c', 'cup');
    expect(fixtureConflicts([first, second])[0]?.gapDays).toBe(2);
  });
  it('rejects invalid dates and gaps', () => {
    expect(() => fixtureConflicts([], 0)).toThrow(RangeError);
    expect(() => fixtureConflicts([match('a', '2026-02-30', 'a', 'b', 'league')])).toThrow(RangeError);
  });
});

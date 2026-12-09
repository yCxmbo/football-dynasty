import { describe, expect, it } from 'vitest';
import { newGame } from './game';

describe('absolute calendar slots', () => {
  it('uses unique chronological dates and contiguous slot indices', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const dates = s.calendar.map(slot => slot.date);
    expect(dates).toEqual([...new Set(dates)].sort());
    expect(s.calendar.map(slot => slot.index)).toEqual(dates.map((_, i) => i + 1));
  });
  it('keeps generated fixtures attached to their dated competition slot', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    expect(s.fixtures.length).toBeGreaterThan(0);
    for (const fixture of s.fixtures) {
      const slot = s.calendar[fixture.matchday - 1];
      expect(slot?.date).toBe(fixture.date);
      expect(slot.entries.some(e => e.comp === fixture.comp && e.round === fixture.round)).toBe(true);
    }
  });
});

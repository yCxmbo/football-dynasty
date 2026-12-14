import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { arrangeFriendly } from './friendlies';

describe('friendly calendar indexing', () => {
  it('preserves one-based fixture references and TV markers after insertion', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const f = s.fixtures.find(f => s.comps[f.comp]?.kind === 'league')!;
    const index = f.matchday;
    s.tvRounds = { [`${s.year}:${f.comp}:${index}`]: true };
    const opponent = Object.values(s.clubs).find(c => c.id !== s.userClubId)!;
    s.friendlyOffers = [{ clubId: opponent.id, kind: 'home', fee: 0 }];
    expect(arrangeFriendly(s, opponent.id)).toBeNull();
    expect(s.calendar.map(slot => slot.index)).toEqual(s.calendar.map((_, i) => i + 1));
    for (const fixture of s.fixtures) {
      const slot = s.calendar[fixture.matchday - 1];
      expect(slot.date).toBe(fixture.date);
      expect(slot.entries.some(e => e.comp === fixture.comp && e.round === fixture.round)).toBe(true);
    }
    expect(s.tvRounds).toEqual({ [`${s.year}:${f.comp}:${index + 1}`]: true });
  });
});

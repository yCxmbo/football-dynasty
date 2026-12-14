import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { setupDomesticLeagueFixtures, leaguesOf, clubsInLeague } from './competitions';

describe('scoped domestic fixture generation', () => {
  it('rebuilds one country regular season without changing other fixtures or cup state', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const ids = new Set(leaguesOf(s, 'eng').map(l => l.id));
    const original = s.fixtures.filter(f => ids.has(f.comp));
    expect(original.length).toBeGreaterThan(0);
    const untouched = s.fixtures.filter(f => !ids.has(f.comp));
    const cups = JSON.stringify(s.cups);
    const groups = JSON.stringify(s.groups);
    expect(() => setupDomesticLeagueFixtures(s, ids)).toThrow(RangeError);
    s.fixtures = [...untouched];
    setupDomesticLeagueFixtures(s, ids);
    const rebuilt = s.fixtures.filter(f => ids.has(f.comp));
    expect(rebuilt.length).toBe(original.length);
    expect(s.fixtures.filter(f => !ids.has(f.comp))).toEqual(untouched);
    expect(JSON.stringify(s.cups)).toBe(cups);
    expect(JSON.stringify(s.groups)).toBe(groups);
    expect(new Set(s.fixtures.map(f => f.id)).size).toBe(s.fixtures.length);
    for (const f of rebuilt) {
      const members = clubsInLeague(s, f.comp);
      expect(members).toContain(f.homeId);
      expect(members).toContain(f.awayId);
      const slot = s.calendar[f.matchday - 1];
      expect(slot.date).toBe(f.date);
      expect(slot.entries.some(e => e.comp === f.comp && e.round === f.round)).toBe(true);
      expect(f.result).toBeUndefined();
    }
  });
});

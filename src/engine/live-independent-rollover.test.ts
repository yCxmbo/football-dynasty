import { describe, expect, it } from 'vitest';
import { newGame, startNewSeason } from './game';
import { hasIndependentLiveCalendar, installIndependentRollovers } from './live-independent-rollover';

describe('experimental live rollover boundary', () => {
  it('requires explicit activation and complete lifecycle ledgers', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    expect(hasIndependentLiveCalendar(s)).toBe(false);
    s.experimentalIndependentRollover = true;
    expect(hasIndependentLiveCalendar(s)).toBe(false);
    s.independentDomesticSeasons = Object.fromEntries(s.world.leagues.map(l => [l.id, { year: s.year }]));
    s.independentContinentalSeasons = Object.fromEntries(Object.values(s.comps).filter(c => c.kind === 'continental').map(c => [c.id, { year: s.year }]));
    expect(hasIndependentLiveCalendar(s)).toBe(true);
    const before = JSON.stringify(s);
    expect(installIndependentRollovers(s)).toBe(false);
    expect(JSON.stringify(s)).toBe(before);
    expect(() => startNewSeason(s)).toThrow('Independent calendars cannot use the shared season reset');
    expect(JSON.stringify(s)).toBe(before);
  });
  it('leaves legacy saves unchanged at the rollover boundary', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const before = JSON.stringify(s);
    expect(installIndependentRollovers(s)).toBe(false);
    expect(JSON.stringify(s)).toBe(before);
  });
});

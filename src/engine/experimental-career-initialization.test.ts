import { describe, expect, it } from 'vitest';
import { newGame, today } from './game';
import { hasIndependentLiveCalendar } from './live-independent-rollover';
import { primaryRegistrationWindow } from './season-profiles';
import { previewDomesticSchedules } from './domestic-schedule-preview';
import type { GameState } from './types';

describe('experimental independent career creation', () => {
  const opts = { seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' as const };
  it('initializes all lifecycle ledgers and starts before the first fixture', () => {
    const s = newGame({ ...opts, experimentalIndependentRollover: true });
    expect(hasIndependentLiveCalendar(s)).toBe(true);
    expect(s.matchday).toBe(1);
    expect(today(s) <= s.calendar[0].date).toBe(true);
    for (const l of s.world.leagues) {
      expect(s.independentDomesticSeasons?.[l.id]).toEqual({ year: s.year });
      expect(today(s) <= primaryRegistrationWindow(l.country, s.year).from).toBe(true);
    }
    for (const c of Object.values(s.comps).filter(c => c.kind === 'continental')) {
      expect(s.independentContinentalSeasons?.[c.id]).toEqual({ year: s.year });
    }
    expect(s.fixtures.length).toBeGreaterThan(0);
    for (const f of s.fixtures) {
      const slot = s.calendar[f.matchday - 1];
      expect(slot.date).toBe(f.date);
      expect(slot.entries.some(e => e.comp === f.comp && e.round === f.round)).toBe(true);
    }
    expect(hasIndependentLiveCalendar(JSON.parse(JSON.stringify(s)) as GameState)).toBe(true);
  });
  it('keeps the ordinary career initialization unchanged unless opted in', () => {
    const s = newGame(opts);
    expect(hasIndependentLiveCalendar(s)).toBe(false);
    expect(s.independentDomesticSeasons).toBeUndefined();
    expect(s.independentContinentalSeasons).toBeUndefined();
    expect(s.experimentalIndependentRollover).toBeUndefined();
    expect(previewDomesticSchedules(s, s.year).length).toBe(s.world.leagues.length);
  });
});

import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { roundsOf } from './competitions';
import { previewDomesticSchedules } from './domestic-schedule-preview';

describe('independent domestic schedule previews', () => {
  it('plans every world league with chronological rounds and no live calendar changes', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const before = JSON.stringify([s.calendar, s.fixtures, s.year]);
    const plans = previewDomesticSchedules(s, 2026);
    expect(plans.map(p => p.leagueId)).toEqual(s.world.leagues.map(l => l.id));
    for (const p of plans) {
      expect(p.rounds.length, p.leagueId).toBe(roundsOf(s, p.leagueId));
      for (let i = 0; i < p.rounds.length; i++) {
        expect(p.rounds[i].round).toBe(i + 1);
        if (i) expect(Date.parse(p.rounds[i].date) - Date.parse(p.rounds[i - 1].date)).toBeGreaterThanOrEqual(3 * 86400000);
      }
    }
    expect(JSON.stringify([s.calendar, s.fixtures, s.year])).toBe(before);
  });
  it('uses different opening dates for calendar-year and cross-year leagues', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const plans = previewDomesticSchedules(s, 2026);
    const england = plans.find(p => p.country === 'eng')!;
    expect(england.format).toBe('cross-year');
    expect(england.rounds[0].date).toBe('2026-08-08');
    for (const p of plans.filter(p => p.format === 'calendar-year')) {
      expect(p.rounds[0].date < england.rounds[0].date).toBe(true);
    }
    expect(() => previewDomesticSchedules(s, 0)).toThrow(RangeError);
  });
});

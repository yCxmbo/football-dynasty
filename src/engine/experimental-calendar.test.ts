import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { makeCalendar } from './competitions';
import { previewDomesticSchedules } from './domestic-schedule-preview';

describe('experimental domestic calendar construction', () => {
  it('combines actual domestic schedules without installing them in a career', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const before = JSON.stringify(s.calendar);
    const slots = makeCalendar(s, s.year, { experimentalDomestic: true });
    const dates = new Map(slots.flatMap(slot => slot.entries.map(e => [JSON.stringify([e.comp, e.round]), slot.date] as const)));
    for (const plan of previewDomesticSchedules(s, s.year)) for (const round of plan.rounds) {
      expect(dates.get(JSON.stringify([plan.leagueId, `Matchday ${round.round}`]))).toBe(round.date);
    }
    expect(slots.map(slot => slot.date)).toEqual([...new Set(slots.map(slot => slot.date))].sort());
    expect(JSON.stringify(s.calendar)).toBe(before);
  });
  it('retains the default shared calendar when the experiment is disabled', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    expect(makeCalendar(s, s.year, { experimentalDomestic: false })).toEqual(makeCalendar(s, s.year));
  });
});

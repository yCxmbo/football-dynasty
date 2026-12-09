import { describe, expect, it } from 'vitest';
import { newGame, playMatchday } from './game';

describe('live domestic completion', () => {
  it('records completion after the final scheduled league slot', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const id = s.clubs.ash.league!;
    const slot = s.calendar.find(x => x.entries.some(e => e.comp === id))!;
    // Reduce the calendar to one league round to exercise the live completion hook.
    s.calendar = s.calendar.slice(0, slot.index);
    s.fixtures = s.fixtures.filter(f => f.matchday <= slot.index);
    for (const [key, comp] of Object.entries(s.comps)) {
      if (comp.leagueId === id && (comp.kind === 'title' || comp.kind === 'playoff')) delete s.comps[key];
    }
    s.matchday = slot.index;
    expect(s.domesticSeasons?.[id]).toBeUndefined();
    playMatchday(s);
    expect(s.domesticSeasons?.[id]).toEqual({ year: s.year, finalizedYear: s.year });
  });
  it('does not finalize a league after its first round in a full calendar', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const id = s.clubs.ash.league!;
    s.matchday = s.calendar.find(x => x.entries.some(e => e.comp === id))!.index;
    playMatchday(s);
    expect(s.domesticSeasons?.[id]?.finalizedYear).toBeUndefined();
  });
});

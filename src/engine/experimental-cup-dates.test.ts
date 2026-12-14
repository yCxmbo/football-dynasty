import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { makeCalendar, topLeague } from './competitions';
import { seasonProfile } from './season-profiles';

describe('experimental domestic cup dates', () => {
  it('shifts domestic cups with their league opening while preserving round intervals', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    // The built-in test world may contain only cross-year domestic cups.
    // Relabel one cup-bearing country as a calendar-year country to exercise
    // a nonzero shift without relying on the optional real-world database.
    const country = Object.values(s.comps).find(c => c.kind === 'cup' && c.country && topLeague(s, c.country))!.country!;
    const calendarCountry = 'bra';
    if (country !== calendarCountry) {
      for (const c of s.world.countries) if (c.id === country) c.id = calendarCountry;
      for (const l of s.world.leagues) if (l.country === country) l.country = calendarCountry;
      for (const c of Object.values(s.comps)) if (c.country === country) c.country = calendarCountry;
    }
    const shared = makeCalendar(s, s.year);
    const mixed = makeCalendar(s, s.year, { experimentalDomestic: true });
    const date = (slots: typeof shared, comp: string, round: string) =>
      Date.parse(slots.find(slot => slot.entries.some(e => e.comp === comp && e.round === round))!.date);
    let shifted = 0;
    for (const c of Object.values(s.comps)) {
      if ((c.kind !== 'cup' && c.kind !== 'super') || !c.country) continue;
      const league = topLeague(s, c.country);
      if (!league) continue;
      const delta = Math.floor((date(mixed, league.id, 'Matchday 1') - date(shared, league.id, 'Matchday 1')) / (7 * 86400000)) * 7 * 86400000;
      if (delta) shifted++;
      for (const round of c.rounds!) {
        expect(date(mixed, c.id, round) - date(shared, c.id, round), c.id + ':' + round).toBe(delta);
      }
    }
    expect(shifted).toBeGreaterThan(0);
  });
  it('leaves cross-year and mixed continental rounds on their existing dates', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const dates = (experimentalDomestic: boolean) => makeCalendar(s, s.year, { experimentalDomestic }).flatMap(slot =>
      slot.entries.filter(e => s.comps[e.comp]?.kind === 'continental' && !Object.entries(s.world.continental.find(c => c.id === e.comp)?.places ?? {}).filter(([, n]) => n > 0).every(([country]) => seasonProfile(country).format === 'calendar-year')).map(e => [e.comp, e.round, slot.date])).sort();
    expect(dates(true)).toEqual(dates(false));
  });
});

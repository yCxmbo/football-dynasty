import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { makeCalendar, topLeague } from './competitions';

describe('experimental continental calendar', () => {
  it('shifts a calendar-year competition while preserving stage intervals', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const def = s.world.continental.find(c => s.comps[c.id])!;
    expect(def).toBeDefined();
    const league = topLeague(s, 'eng')!;
    league.country = 'bra';
    def.places = { bra: 1 };
    const shared = makeCalendar(s, s.year);
    const mixed = makeCalendar(s, s.year, { experimentalDomestic: true });
    const date = (slots: typeof shared, comp: string, round: string) =>
      Date.parse(slots.find(slot => slot.entries.some(e => e.comp === comp && e.round === round))!.date);
    const opening = topLeague(s, 'bra')!;
    const shift = Math.floor((date(mixed, opening.id, 'Matchday 1') - date(shared, opening.id, 'Matchday 1')) / (7 * 86400000)) * 7 * 86400000;
    expect(shift).toBeLessThan(0);
    for (const round of s.comps[def.id].rounds!) {
      expect(date(mixed, def.id, round) - date(shared, def.id, round)).toBe(shift);
    }
    def.places = { bra: 1, esp: 1 };
    const mixedRegion = makeCalendar(s, s.year, { experimentalDomestic: true });
    for (const round of s.comps[def.id].rounds!) {
      expect(date(mixedRegion, def.id, round)).toBe(date(shared, def.id, round));
    }
  });
});

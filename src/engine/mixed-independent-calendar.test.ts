import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { newGame, playMatchday, today, seasonOver } from './game';
import { career } from './career';
import { domesticSeasonAnchor } from './fixture-dates';
import { hasIndependentLiveCalendar } from './live-independent-rollover';
import { independentRolloverCandidates } from './independent-rollover-controller';
import { compactJSON, expandJSON } from '../savecodec';
import type { GameState } from './types';

/** Synthetic mixed world: keep the existing European qualification field
 * intact and add a small Brazilian pyramid outside that field. */
function mixedWorld() {
  const world = builtinWorld();
  world.countries.push({ id: 'bra', name: 'Brazil', superCup: false });
  world.leagues.push({ id: 'bra-test', country: 'bra', name: 'Brazil Test League', tier: 1, promote: 0, relegate: 0, tv: 500000 });
  for (let i = 0; i < 12; i++) world.clubs.push({
    id: 'bra-test-' + i, name: 'Brazil Test Club ' + i, country: 'bra',
    league: 'bra-test', reputation: 45 + i, capacity: 15000,
  });
  return world;
}

describe('mixed independent calendar diagnostic', () => {
  it('runs overlapping Brazilian and European seasons and verifies timeline integrity', () => {
    let s: GameState = newGame({ seed: 73, userClubId: 'ash', managerName: 'Mixed calendar', currency: 'EUR', world: mixedWorld(), experimentalIndependentRollover: true });
    expect(hasIndependentLiveCalendar(s)).toBe(true);
    const year = s.year;
    const opening = (id: string) => s.calendar.find(slot => slot.entries.some(e => e.comp === id && e.round === 'Matchday 1'))!.date;
    expect(opening('bra-test')).toBe(domesticSeasonAnchor('bra', year).toISOString().slice(0, 10));
    expect(opening('bra-test') < opening('eng1')).toBe(true);
    const start = today(s);
    let steps = 0;
    let stop = 'step limit';
    const transitions: Array<{ date: string; brazil: number; england: number }> = [];
    let last = '';
    while (steps < 180) {
      if (career(s).sacked) { stop = 'manager dismissed'; break; }
      career(s).trust = 100;
      const before = today(s);
      playMatchday(s);
      steps++;
      expect(today(s) >= before).toBe(true);
      const brazil = s.independentDomesticSeasons!['bra-test'].year;
      const england = s.independentDomesticSeasons!.eng1.year;
      const key = brazil + ':' + england;
      if (key !== last) { transitions.push({ date: today(s), brazil, england }); last = key; }
      if (steps % 20 === 0 || seasonOver(s)) {
        const dates = s.calendar.map(slot => slot.date);
        expect(dates).toEqual([...new Set(dates)].sort());
        expect(new Set(s.fixtures.map(f => f.id)).size).toBe(s.fixtures.length);
        for (const f of s.fixtures) {
          const slot = s.calendar[f.matchday - 1];
          expect(slot?.date, f.id).toBe(f.date);
          expect(slot.entries.some(e => e.comp === f.comp && e.round === f.round), f.id).toBe(true);
          if (f.matchday < s.matchday) expect(f.result, f.id).toBeDefined();
        }
        const encoded = compactJSON(s);
        s = expandJSON(encoded);
        expect(compactJSON(s)).toBe(encoded);
      }
      if (seasonOver(s)) { stop = 'calendar exhausted'; break; }
      if (brazil > year && england > year) { stop = 'both calendars advanced'; break; }
    }
    expect(steps).toBeGreaterThan(0);
    console.log('MIXED_INDEPENDENT_CALENDAR ' + JSON.stringify({
      start, end: today(s), steps, stop, transitions,
      candidates: independentRolloverCandidates(s),
      brazilArchive: Object.keys(s.domesticCompetitionArchive?.bra ?? {}),
    }));
  }, 240_000);
});

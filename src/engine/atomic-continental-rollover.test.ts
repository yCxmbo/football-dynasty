import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { topLeague } from './competitions';
import { prepareAtomicContinentalRollover } from './atomic-continental-rollover';
import type { GameState } from './types';

describe('atomic continental rollover', () => {
  it('rejects unfinished competitions, then archives and regenerates completed fields', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const scope = new Set(Object.values(s.comps).filter(c => c.kind === 'continental').map(c => c.id));
    expect(scope.size).toBeGreaterThan(0);
    const before = JSON.stringify(s);
    expect(prepareAtomicContinentalRollover(s, scope, '2026-01-01')).toBeUndefined();
    expect(JSON.stringify(s)).toBe(before);
    // Use the already configured fields as synthetic domestic qualification
    // results, retaining tournament formats and avoiding filler changes.
    const year = s.year;
    const cutoff = s.calendar[s.calendar.length - 1].date;
    for (const id of scope) {
      const entrants = s.qualified[id];
      const matches = s.fixtures.filter(f => f.comp === id);
      expect(entrants.length).toBeGreaterThan(0);
      const result = { score: [2, 1] } as NonNullable<GameState['fixtures'][number]['result']>;
      for (const f of matches) f.result = result;
      for (const slot of s.calendar) for (const e of slot.entries) {
        if (e.comp !== id || matches.some(f => f.round === e.round)) continue;
        s.fixtures.push({ id: 'synthetic-' + id + '-' + slot.index, comp: id, round: e.round, date: slot.date, matchday: slot.index, homeId: entrants[0], awayId: entrants[1], result });
      }
      const final = s.fixtures.find(f => f.comp === id && f.round === 'Final')!;
      s.cups[id] = { round: 0, alive: [final.homeId], exits: {}, winner: final.homeId, runnerUp: final.awayId };
    }
    s.matchday = s.calendar.length + 1;
    s.today = cutoff;
    // A deterministic synthetic definition assigns all current entrants to
    // their own countries, with a single archived table per country.
    const countries = new Set<string>();
    for (const def of s.world.continental) {
      def.cupWinners = false;
      def.places = {};
      for (const id of s.qualified[def.id]) {
        const country = s.clubs[id].country;
        def.places[country] = (def.places[country] ?? 0) + 1;
        countries.add(country);
      }
    }
    for (const country of countries) {
      const league = topLeague(s, country);
      // External filler nations may have no playable pyramid. Supply a
      // synthetic archived source league without changing calendar generation.
      if (!league) {
        for (const def of s.world.continental) delete def.places[country];
        continue;
      }
      const ids = [...s.world.continental].sort((a,b) => a.rank-b.rank).flatMap(def => s.qualified[def.id].filter(id => s.clubs[id].country === country));
      ((s.domesticCompetitionArchive ??= {})[country] ??= {})[year] = {
        year, standings: { [league.id]: ids.map((clubId,i) => ({ clubId, pos:i+1,p:1,w:1,d:0,l:0,gf:2,ga:1,pts:3 })) },
        champions: {}, moves: {}, playoffs: {}, matches: [{ id:'source-'+country,comp:league.id,round:'Matchday 1',date:cutoff,homeId:ids[0],awayId:ids[0],score:[2,1] }],
      };
    }
    const original = JSON.stringify(s);
    const rolled = prepareAtomicContinentalRollover(s, scope, cutoff);
    expect(JSON.stringify(s)).toBe(original);
    expect(rolled).toBeDefined();
    for (const id of scope) {
      expect(rolled!.continentalCompetitionArchive?.[id]?.[year]?.state.winner).toBe(s.cups[id].winner);
      expect(rolled!.independentContinentalSeasons?.[id]?.year).toBe(year+1);
      const fresh = rolled!.fixtures.filter(f => f.comp === id);
      expect(fresh.length).toBeGreaterThan(0);
      expect(fresh.every(f => !f.result && f.date > cutoff)).toBe(true);
    }
    expect(prepareAtomicContinentalRollover(rolled!, scope, cutoff)).toBeUndefined();
  });
});

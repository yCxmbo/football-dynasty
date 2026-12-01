import { describe, expect, it } from 'vitest';
import { newGame, playMatchday, startNewSeason, totalMatchdays } from './game';
import { realWorld } from '../data/real';
import { fixturesOf, leagueTableOf, roundsOf, zoneTable } from './competitions';

describe("Argentina's Apertura and Clausura, and odd-sized leagues", () => {
  it("two zones of 15, two tournaments with knockouts, an annual table; Belgium's 15-club second tier has a bye each round", () => {
    const s = newGame({ seed: 8, userClubId: 'arg-boca', managerName: 'T', currency: 'EUR', world: realWorld(), source: 'real' });
    expect(roundsOf(s, 'arg1')).toBe(34);
    const z = s.zones!.arg1;
    expect([z[0].length, z[1].length]).toEqual([15, 15]);
    const fx = fixturesOf(s, 'arg1');
    expect(fx.length).toBe(2 * (2 * (15 * 14) / 2 + 2 * 15)); // each zone's round robin plus the derby round and the drawn interzonal round, twice
    // Boca meet River in the interzonal round of each tournament, home and away swapped
    const superclasico = fx.filter((f) => [f.homeId, f.awayId].sort().join() === 'arg-boca,arg-river');
    expect(superclasico.length).toBe(2);
    expect(superclasico[0].homeId).not.toBe(superclasico[1].homeId);
    // every club plays two interzonal games per tournament, against two different clubs
    const zoneOf = (id: string) => (z[0].includes(id) ? 0 : 1);
    const inter = fx.filter((f) => Number(f.round.replace('Matchday ', '')) <= 17 && zoneOf(f.homeId) !== zoneOf(f.awayId));
    for (const id of [...z[0], ...z[1]]) {
      const opp = inter.filter((f) => f.homeId === id || f.awayId === id).map((f) => (f.homeId === id ? f.awayId : f.homeId));
      expect(new Set(opp).size).toBe(2);
    }
    expect(roundsOf(s, 'bel2')).toBe(30);
    const W = totalMatchdays(s);
    let apertura = false;
    for (let i = 0; i < W; i++) {
      playMatchday(s);
      if (!apertura && s.cups['tpa-arg1']) {
        apertura = true;
        // the knockout starts only once the Apertura's 17 rounds are played; 16 clubs, eight from each zone
        expect(fixturesOf(s, 'arg1').filter((f) => Number(f.round.replace('Matchday ', '')) <= 17).every((f) => f.result)).toBe(true);
        expect(s.cups['tpa-arg1'].alive.length).toBe(16);
        expect(zoneTable(s, 'arg1', 0, 0)[0].p).toBe(16); // 14 zone games (a bye each round in a zone of 15) plus two interzonal games
      }
    }
    expect(apertura).toBe(true);
    const ap = s.cups['tpa-arg1']?.winner, cl = s.cups['tpc-arg1']?.winner;
    expect(ap && cl).toBeTruthy();
    expect(leagueTableOf(s, 'arg1')[0].p).toBe(32);
    expect(fixturesOf(s, 'bel2').every((f) => f.result)).toBe(true);
    const bottom = leagueTableOf(s, 'arg1').slice(-2).map((r) => r.clubId);
    startNewSeason(s);
    expect(s.manager.trophies.length + Object.values(s.clubs).length).toBeGreaterThan(0);
    expect(bottom.every((id) => s.clubs[id].league === 'arg2')).toBe(true); // relegated on the annual table
    const z2 = s.zones!.arg1;
    expect([z2[0].length, z2[1].length]).toEqual([15, 15]);
    expect(fixturesOf(s, 'arg1').length).toBe(2 * (2 * (15 * 14) / 2 + 2 * 15));
  }, 180000);
});

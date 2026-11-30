import { describe, expect, it } from 'vitest';
import { newGame, playMatchday, startNewSeason, totalMatchdays } from './game';
import { realWorld } from '../data/real';
import { fixturesOf, roundsOf } from './competitions';

describe('one round robin and odd-sized leagues', () => {
  it('Argentina plays 30 clubs once each in 29 rounds; Belgium\'s 15-club second tier has a bye each round; the season ends normally', () => {
    const s = newGame({ seed: 8, userClubId: 'arg-boca', managerName: 'T', currency: 'EUR', world: realWorld(), source: 'real' });
    expect(roundsOf(s, 'arg1')).toBe(29);
    const fx = fixturesOf(s, 'arg1');
    expect(fx.length).toBe((30 * 29) / 2);
    const pairs = new Set(fx.map((f) => [f.homeId, f.awayId].sort().join('|')));
    expect(pairs.size).toBe(fx.length);
    const home: Record<string, number> = {};
    for (const f of fx) home[f.homeId] = (home[f.homeId] ?? 0) + 1;
    for (const n of Object.values(home)) expect(Math.abs(n - 14.5)).toBeLessThanOrEqual(1.5);
    expect(roundsOf(s, 'bel2')).toBe(30);
    expect(fixturesOf(s, 'bel2').length).toBe(15 * 14);
    for (let i = 0, n = totalMatchdays(s); i < n; i++) playMatchday(s);
    expect(fixturesOf(s, 'arg1').every((f) => f.result)).toBe(true);
    expect(fixturesOf(s, 'bel2').every((f) => f.result)).toBe(true);
    startNewSeason(s);
    expect(Object.values(s.clubs).filter((c) => c.league === 'arg1').length).toBe(30);
    expect(fixturesOf(s, 'arg1').length).toBe((30 * 29) / 2);
  }, 120000);
});

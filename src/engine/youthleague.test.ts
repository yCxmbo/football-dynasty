import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { newGame, playMatchday, seasonOver } from './game';
import { squadOf } from './index';
import { buildYouth, youthOf, youthPlayFactor, youthTable } from './youthleague';

const game = (seed: number) => {
  const w = builtinWorld();
  return newGame({ seed, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
};

describe('youth and reserve leagues', () => {
  it('a single round robin among your league\'s clubs, at both levels', () => {
    const s = game(3);
    const y = buildYouth(s)!;
    const clubs = Object.values(s.clubs).filter((c) => c.league === s.clubs[s.userClubId].league);
    for (const level of ['U21', 'U18'] as const) {
      const lg = y.leagues[level];
      expect(lg.rounds).toHaveLength(clubs.length - 1 + (clubs.length % 2));
      const pairs = lg.rounds.flat().map(([h, a]) => [h, a].sort().join('|'));
      expect(new Set(pairs).size).toBe(pairs.length);
      expect(pairs.length).toBe((clubs.length * (clubs.length - 1)) / 2);
    }
  });

  it('a season plays every round; tables add up; playing time helps development', () => {
    const s = game(4);
    for (let g = 0; !seasonOver(s) && !s.career?.sacked && g < 500; g++) playMatchday(s);
    const y = s.youthLeagues!;
    for (const level of ['U21', 'U18'] as const) {
      const lg = y.leagues[level];
      expect(lg.played).toBe(lg.rounds.length);
      const t = youthTable(y, level);
      expect(t.reduce((a, r) => a + r.p, 0)).toBe(lg.results.length * 2);
      expect(t.reduce((a, r) => a + r.gf, 0)).toBe(t.reduce((a, r) => a + r.ga, 0));
      for (const r of t) expect(r.pts).toBe(r.w * 3 + r.d);
      const goals = lg.results.reduce((a, r) => a + r.hg + r.ag, 0) / lg.results.length;
      expect(goals).toBeGreaterThan(1.5);
      expect(goals).toBeLessThan(5);
    }
    const kid = squadOf(s, s.userClubId).find((p) => p.squad === 'U21' && y.stats[p.id]?.apps);
    expect(kid).toBeTruthy();
    expect(youthPlayFactor(s, kid!)).toBeGreaterThan(1);
    // first-teamers are untouched
    expect(youthPlayFactor(s, squadOf(s, s.userClubId).find((p) => p.squad === 'First team')!)).toBe(1);
  });

  it('a change of league, a new season or an old save builds fresh leagues', () => {
    const s = game(5);
    const y = youthOf(s)!;
    const other = s.world.leagues.find((l) => l.id !== y.leagueId && l.country === s.clubs[s.userClubId].country)!;
    s.clubs[s.userClubId].league = other.id;
    expect(youthOf(s)!.leagueId).toBe(other.id);
    delete s.youthLeagues;
    expect(youthOf(s)).toBeTruthy();
    s.year += 1;
    expect(youthOf(s)!.year).toBe(s.year);
  });
});

import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { newGame } from './game';
import { squadOf } from './index';
import { AI_STEP, createLive, runToEnd, toResult } from './live';
import { pickLineup } from './match';
import { quickResult } from './quickmatch';
import { createRng } from './rng';
import type { MatchResult } from './types';
import { effectOf } from './weather';

const SAMPLE = 600;
const sum = (a: readonly number[]) => a.reduce((n, v) => n + v, 0);
function report(results: MatchResult[]) {
  const n = results.length;
  const ratings = results.flatMap((r) => [...r.ratings.home, ...r.ratings.away]);
  const mean = (f: (r: MatchResult) => number) => sum(results.map(f)) / n;
  return {
    matches: n,
    goals: mean((r) => sum(r.score)),
    shots: mean((r) => sum(r.stats.shots)),
    onTarget: mean((r) => sum(r.stats.onTarget)),
    xg: mean((r) => sum(r.stats.xg)),
    fouls: mean((r) => sum(r.stats.fouls)),
    yellow: mean((r) => sum(r.stats.yellow)),
    red: mean((r) => sum(r.stats.red)),
    injuries: ratings.filter((r) => r.injured).length / n,
    substitutions: ratings.filter((r) => r.subbedOn !== undefined).length / n,
    homeWin: mean((r) => Number(r.score[0] > r.score[1])),
    draw: mean((r) => Number(r.score[0] === r.score[1])),
    awayWin: mean((r) => Number(r.score[0] < r.score[1])),
    rating: sum(ratings.map((r) => r.rating)) / ratings.length,
    ratingBelow6: ratings.filter((r) => r.rating < 6).length / ratings.length,
    ratingAbove8: ratings.filter((r) => r.rating >= 8).length / ratings.length,
  };
}

describe('match engine calibration benchmark', () => {
  it('reports comparable fixed-seed quick and detailed simulation statistics', () => {
    const world = builtinWorld();
    const s = newGame({ seed: 42, userClubId: world.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'Benchmark', currency: 'EUR', world, source: 'builtin' });
    const clubs = Object.values(s.clubs).filter((c) => c.league === 'eng1');
    const sides = clubs.map((c) => {
      const sq = squadOf(s, c.id);
      const xi = pickLineup(sq, '4-3-3').map((id) => s.players[id]);
      return { id: c.id, name: c.name, xi, bench: sq.filter((p) => !xi.includes(p) && p.squad === 'First team').slice(0, 9), formation: '4-3-3' as const, boost: 1 };
    });
    expect(sides.length).toBeGreaterThan(1);
    const quick: MatchResult[] = [], detailed: MatchResult[] = [];
    for (let i = 0; i < SAMPLE; i++) {
      const home = sides[i % sides.length];
      const away = sides[(i % sides.length + 1 + Math.floor(i / sides.length) % (sides.length - 1)) % sides.length];
      const seed = 10000 + i;
      quick.push(quickResult(createRng(seed), home, away, { weather: effectOf(undefined) }).result);
      const lm = createLive(seed, home, away, 'Benchmark');
      lm.step = AI_STEP;
      runToEnd(lm);
      detailed.push(toResult(lm, home.id, away.id).result);
    }
    const q = report(quick), d = report(detailed);
    // Print stable machine-readable metrics to the CI logs. Broad guardrails catch
    // catastrophic regressions; tighter calibration requires reviewing the measured data.
    console.log('MATCH_CALIBRATION ' + JSON.stringify({ quick: q, detailed: d }));
    for (const r of [...quick, ...detailed]) {
      for (const i of [0, 1] as const) {
        expect(r.stats.shots[i]).toBeGreaterThanOrEqual(r.stats.onTarget[i]);
        expect(r.stats.onTarget[i]).toBeGreaterThanOrEqual(r.score[i]);
        expect(Number.isFinite(r.stats.xg[i])).toBe(true);
        expect(r.stats.xg[i]).toBeGreaterThanOrEqual(0);
      }
      for (const p of [...r.ratings.home, ...r.ratings.away]) {
        expect(p.rating).toBeGreaterThanOrEqual(4.5);
        expect(p.rating).toBeLessThanOrEqual(10);
      }
    }
    // Detect both the near-zero rotation and automatic five-change regressions.
    expect(q.substitutions).toBeGreaterThan(0.5 * d.substitutions);
    expect(q.substitutions).toBeLessThan(1.5 * d.substitutions);
    // Rating distributions should remain comparable without erasing individual variation.
    expect(Math.abs(q.rating - d.rating)).toBeLessThan(0.15);
    expect(Math.abs(q.ratingBelow6 - d.ratingBelow6)).toBeLessThan(0.08);
    expect(Math.abs(q.ratingAbove8 - d.ratingAbove8)).toBeLessThan(0.02);
    for (const m of [q, d]) {
      expect(m.goals).toBeGreaterThan(1);
      expect(m.goals).toBeLessThan(6);
      expect(m.shots).toBeGreaterThan(5);
      expect(m.shots).toBeLessThan(45);
      expect(m.homeWin + m.draw + m.awayWin).toBeCloseTo(1);
    }
  }, 60_000);
});

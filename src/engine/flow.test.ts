import { describe, expect, it } from 'vitest';
import { newGame, startUserMatch } from './game';
import { runToEnd, toResult } from './live';
import { passMap, HEAT_COLS, HEAT_ROWS } from './flow';

describe('pitch maps', () => {
  it('your matches record territory, shot spots and a pass map, without changing the result', () => {
    const s = newGame({ seed: 151, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const a1 = structuredClone(s), a2 = structuredClone(s);
    const lm = startUserMatch(a1)!;
    runToEnd(lm);
    const a = toResult(lm, 'h', 'a').result.analysis!;
    // territory: every minute somewhere
    expect(a.heat!.length).toBe(HEAT_COLS * HEAT_ROWS);
    expect(a.heat!.reduce((x, y) => x + y, 0)).toBe(a.xg.length - 1);
    // every shot has a spot and a rough xG; penalties from the spot
    for (const c of a.chances) {
      expect(c.x).toBeGreaterThan(0); expect(c.x).toBeLessThan(35);
      expect(Math.abs(c.y!)).toBeLessThanOrEqual(1);
      if (c.src === 'penalty') expect([c.x, c.y]).toEqual([11, 0]);
    }
    // a pass map for each side: eleven or so players, the busiest combinations
    for (const side of [0, 1] as const) {
      const pm = passMap(a, side)!;
      expect(pm.nodes.length).toBeGreaterThanOrEqual(10);
      expect(pm.links.length).toBeGreaterThan(5);
      for (const n of pm.nodes) { expect(n.x).toBeGreaterThan(0); expect(n.x).toBeLessThan(1); }
    }
    // the home side's keeper stands near the home goal, the away keeper near the other
    const gk = (side: 0 | 1) => passMap(a, side)!.nodes.reduce((m, n) => (side === 0 ? (n.x < m.x ? n : m) : (n.x > m.x ? n : m)));
    expect(gk(0).x).toBeLessThan(0.2); expect(gk(1).x).toBeGreaterThan(0.8);
    // recording changes nothing: the same match without analysis ends the same way
    const lm2 = startUserMatch(a2)!;
    delete lm2.analysis;
    runToEnd(lm2);
    expect(lm2.score).toEqual(lm.score);
    expect(lm2.events.map((e) => e.text)).toEqual(lm.events.map((e) => e.text));
  });
});

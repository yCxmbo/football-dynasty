import { describe, expect, it } from 'vitest';
import { setupQuickMatch } from './exhibition';
import { builtinWorld } from './builtin';
import { realWorld } from '../data/real';
import { runToEnd, toResult } from './live';

describe('quick match', () => {
  it('plays any two clubs, with you managing either side, and records the analysis', () => {
    const w = builtinWorld();
    const [a, b] = w.clubs.filter((c) => c.league).slice(0, 2);
    const q = setupQuickMatch({ world: w, source: 'builtin', homeId: a.id, awayId: b.id, side: 'away', seed: 3 });
    expect(q.g.userClubId).toBe(b.id);
    expect(q.lm.away.user).toBe(true);
    expect(q.lm.home.user).toBe(false);
    runToEnd(q.lm);
    const r = toResult(q.lm, a.id, b.id).result;
    expect(r.analysis?.heat).toBeTruthy();
    expect(() => setupQuickMatch({ world: w, source: 'builtin', homeId: a.id, awayId: a.id, side: 'home' })).toThrow();
  });
  it('works across countries in the real world', () => {
    const q = setupQuickMatch({ world: realWorld(), source: 'real', homeId: 'esp-barcelona', awayId: 'bra-flamengo', side: 'home', seed: 4, neutral: true, knockout: true });
    expect(q.lm.home.name).not.toBe(q.lm.away.name);
    expect(q.lm.home.xi.filter(Boolean).length).toBe(11);
    expect(q.lm.away.xi.filter(Boolean).length).toBe(11);
    expect(q.lm.knockout).toBe(true);
  });
});

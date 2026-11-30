import { describe, expect, it } from 'vitest';
import { advise, takeAdvice } from './assistant';
import { builtinWorld } from './builtin';
import { newGame, startUserMatch } from './game';
import { tick, type LiveMatch } from './live';

const match = (seed = 101) => {
  const w = builtinWorld();
  const s = newGame({ seed, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
  const lm = startUserMatch(s)!;
  const key = s.fixtures.find((f) => f.matchday === s.matchday && (f.homeId === s.userClubId || f.awayId === s.userClubId))!.homeId === s.userClubId ? 'home' as const : 'away' as const;
  return { lm, key };
};
const to = (lm: LiveMatch, minute: number) => { while (lm.minute < minute && !lm.done) tick(lm); };

describe('the assistant in the dugout', () => {
  it('a tired player: bring on a fresh one; taking the advice makes the change', () => {
    const { lm, key } = match();
    to(lm, 60);
    const tired = lm[key].xi.find((id) => id && lm.players[id].pos !== 'GK')!;
    for (const id of lm[key].xi) if (id) delete lm.perf[id].card;
    lm.players[tired].condition = 40;
    const a = advise(lm, key, 18)!;
    expect(a.kind).toBe('tired');
    expect(a.offId).toBe(tired);
    expect(takeAdvice(lm, key, a)).toBeNull();
    expect(lm[key].xi).not.toContain(tired);
    expect(lm[key].xi).toContain(a.onId);
  });

  it('chasing late: go more attacking; a narrow lead late: drop deeper; dismissed advice stays dismissed', () => {
    const { lm, key } = match(102);
    to(lm, 76);
    for (const id of lm[key].xi) if (id) { lm.players[id].condition = 100; delete lm.perf[id].card; }
    const si = key === 'home' ? 0 : 1;
    lm.score[si] = 0; lm.score[1 - si] = 1;
    const a = advise(lm, key, 18)!;
    expect(a.kind).toBe('attack');
    takeAdvice(lm, key, a);
    expect(['attacking', 'very attacking']).toContain(lm[key].instr?.mentality);
    to(lm, 84);
    lm.score[si] = 2; lm.score[1 - si] = 1;
    for (const id of lm[key].xi) if (id) { lm.players[id].condition = 100; delete lm.perf[id].card; }
    const d = advise(lm, key, 18)!;
    expect(d.kind).toBe('defend');
    expect(advise(lm, key, 18, new Set([d.id]))?.id).not.toBe(d.id);
  });

  it('a weaker assistant spots problems later and picks worse', () => {
    let goodSeen = 0, weakSeen = 0, goodBest = 0, weakBest = 0;
    for (let i = 0; i < 20; i++) {
      const { lm, key } = match(200 + i);
      to(lm, 52);
      const id = lm[key].xi.find((x) => x && lm.players[x].pos !== 'GK')!;
      lm.players[id].condition = 67; // a good assistant notices this; a poor one not yet
      const g = advise(lm, key, 20), w = advise(lm, key, 2);
      if (g?.kind === 'tired') goodSeen++;
      if (w?.kind === 'tired') weakSeen++;
      lm.players[id].condition = 40;
      const g2 = advise(lm, key, 20), w2 = advise(lm, key, 2);
      if (g2?.onId) goodBest++;
      if (w2?.onId && w2.onId === g2?.onId) weakBest++;
    }
    expect(goodSeen).toBeGreaterThan(weakSeen);
    expect(weakBest).toBeLessThanOrEqual(goodBest);
  });
});

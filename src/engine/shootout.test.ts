import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { newGame } from './game';
import { squadOf } from './index';
import { createLive, runToEnd, setShootoutOrder, shootoutState, takeKick, toResult, type LiveMatch } from './live';
import { pickLineup } from './match';

const setup = () => {
  const w = builtinWorld();
  const s = newGame({ seed: 9, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
  const clubs = Object.values(s.clubs).filter((c) => c.league === 'eng1');
  const side = (id: string, user: boolean) => { const sq = squadOf(s, id); const xi = pickLineup(sq, '4-3-3').map((x) => s.players[x]); return { xi, bench: sq.filter((p) => !xi.includes(p)).slice(0, 7), formation: '4-3-3' as const, name: s.clubs[id].name, user }; };
  /** Drawn knockout ties, from many seeds. */
  const ties = (user: boolean, n: number) => {
    const out: LiveMatch[] = [];
    for (let seed = 1; out.length < n && seed < 2000; seed++) {
      const lm = createLive(seed, side(clubs[0].id, user), side(clubs[1].id, false), 'Ground', { knockout: true });
      runToEnd(lm);
      if (lm.score[0] === lm.score[1]) out.push(lm);
    }
    return out;
  };
  return { ties };
};

describe('managed penalty shootouts', () => {
  it('a tie you are in goes to a shootout taken kick by kick, in the order you set, and always ends with a winner', () => {
    const { ties } = setup();
    const all = ties(true, 40);
    expect(all.length).toBe(40);
    let sudden = 0, kicks = 0, scored = 0;
    for (const lm of all) {
      expect(lm.done).toBe(true);
      expect(lm.pens).toBeUndefined();
      expect(lm.shootout).toBeDefined();
      const order = [...lm.shootout!.order[0]].reverse();
      setShootoutOrder(lm, 'home', order);
      expect(lm.shootout!.order[0][0]).toBe(order[0]);
      takeKick(lm, 'place');
      expect(lm.shootout!.kicks[0].id).toBe(order[0]);
      while (!lm.pens) takeKick(lm);
      expect(lm.pens[0]).not.toBe(lm.pens[1]);
      const st = shootoutState(lm);
      if (st.taken[0] > 5) sudden++;
      kicks += lm.shootout!.kicks.length; scored += lm.shootout!.kicks.filter((k) => k.scored).length;
      // the order can't change once kicks have started
      setShootoutOrder(lm, 'home', [...order].reverse());
      expect(lm.shootout!.order[0][0]).toBe(order[0]);
    }
    expect(scored / kicks).toBeGreaterThan(0.65);
    expect(scored / kicks).toBeLessThan(0.85);
    expect(sudden).toBeGreaterThan(0);
  });

  it('computer-only ties are settled at once, and an unfinished shootout is played out at full time', () => {
    const { ties } = setup();
    for (const lm of ties(false, 5)) { expect(lm.shootout).toBeUndefined(); expect(lm.pens).toBeDefined(); }
    const [lm] = ties(true, 1);
    const { result } = toResult(lm, 'h', 'a');
    expect(result.pens).toBeDefined();
    expect(result.winnerId).toBe(result.pens![0] > result.pens![1] ? 'h' : 'a');
  });
});

import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { newGame, repairLineup } from './game';
import { applyRotation, keepForNext, rotationAdvice } from './rotation';

const game = () => {
  const w = builtinWorld();
  const s = newGame({ seed: 131, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
  s.lineup = repairLineup(s);
  for (const p of Object.values(s.players)) if (p.clubId === s.userClubId) p.condition = 100;
  return s;
};

describe('rotation advice', () => {
  it('a fresh team: nothing to suggest', () => {
    expect(rotationAdvice(game())).toEqual([]);
  });

  it('a worn-out starter: rest him for the best fresh player in his position; applying it changes only that slot', () => {
    const s = game();
    let slot = -1, adv: ReturnType<typeof rotationAdvice> = [];
    for (let i = 1; i < 11 && !adv.length; i++) { s.players[s.lineup[i]].condition = 65; adv = rotationAdvice(s); if (adv.length) slot = i; else s.players[s.lineup[i]].condition = 100; }
    const tired = s.players[s.lineup[slot]];
    expect(adv).toHaveLength(1);
    expect(adv[0].offId).toBe(tired.id);
    expect(adv[0].reason).toMatch(/Worn out/);
    const on = s.players[adv[0].onId];
    expect(on.ability).toBeGreaterThanOrEqual(tired.ability * 0.8);
    const before = [...s.lineup];
    applyRotation(s, adv);
    expect(s.lineup[slot]).toBe(on.id);
    expect(s.lineup.filter((id, i) => id !== before[i])).toHaveLength(1);
  });

  it('keep a player in, and the advice to rest him goes away', () => {
    const s = game();
    let id = '';
    for (let i = 1; i < 11 && !id; i++) { s.players[s.lineup[i]].condition = 65; if (rotationAdvice(s).length) id = s.lineup[i]; else s.players[s.lineup[i]].condition = 100; }
    expect(rotationAdvice(s)).toHaveLength(1);
    keepForNext(s, id);
    expect(rotationAdvice(s)).toEqual([]);
  });
});

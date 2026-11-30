import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { newGame, playMatchday, seasonOver } from './game';
import { goalsNow, goalWageFactor, judgeGoals, progress } from './goals';
import { POS_GROUP } from './ratings';
import { wageDemand } from './transfers';

const game = () => {
  const w = builtinWorld();
  return newGame({ seed: 81, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
};

describe('personal player goals', () => {
  it('a new season sets up to six goals that fit each player', () => {
    const s = game();
    const goals = goalsNow(s);
    expect(goals.length).toBeGreaterThanOrEqual(4);
    expect(goals.length).toBeLessThanOrEqual(6);
    for (const g of goals) {
      const p = s.players[g.playerId];
      expect(p.clubId).toBe(s.userClubId);
      if (g.kind === 'cleanSheets') expect(p.pos).toBe('GK');
      if (g.kind === 'goals') expect(['ST', 'W']).toContain(POS_GROUP[p.pos]);
      if (g.kind === 'starts') expect(p.age).toBeLessThanOrEqual(21);
    }
  });

  it('progress counts through the season; met goals lift value and soften the next wage demand, missed ones hurt morale', () => {
    const s = game();
    for (let g = 0; g < 12 && !seasonOver(s); g++) playMatchday(s);
    const goals = goalsNow(s);
    expect(goals.some((g) => progress(s.players[g.playerId], g) > 0)).toBe(true);
    // one goal made easy, one made impossible
    const [easy, hard] = goals.filter((g) => g.kind !== 'rating');
    easy.target = 0; hard.target = 999;
    const pe = s.players[easy.playerId], ph = s.players[hard.playerId];
    const value = pe.value, wageBefore = wageDemand(s, pe, true);
    const msg = judgeGoals(s)!;
    expect(msg.subject).toMatch(/^Players' goals: \d of \d met$/);
    expect(easy.result).toBe('met');
    expect(pe.value).toBeGreaterThan(value);
    expect(pe.morale).toBe('high');
    expect(hard.result).toBe('missed');
    expect(ph.morale).toBe('low');
    expect(goalWageFactor(s, pe)).toBe(0.95);
    expect(wageDemand(s, pe, true)).toBeLessThan(wageBefore);
  });
});

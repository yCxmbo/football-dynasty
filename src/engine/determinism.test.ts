import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { newGame, playMatchday } from './game';

describe('determinism', () => {
  it('the same seed plays out exactly the same way', () => {
    const run = () => {
      const w = builtinWorld();
      const s = newGame({ seed: 21, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
      for (let i = 0; i < 14; i++) playMatchday(s);
      return JSON.stringify({ fixtures: s.fixtures.map((f) => [f.id, f.result?.score, f.result?.pens, f.tv]), players: Object.values(s.players).map((p) => [p.id, p.clubId, p.ability, p.condition, p.current]) });
    };
    expect(run()).toBe(run());
  }, 120_000);
});

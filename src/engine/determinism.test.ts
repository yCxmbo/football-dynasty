import { describe, expect, it } from 'vitest';
import { leagueTableOf } from './competitions';
import { newGame, playMatchday } from './game';

const run = () => {
  const s = newGame({ seed: 17, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
  for (let i = 0; i < 12; i++) playMatchday(s);
  return JSON.stringify([s.world.leagues.map((l) => leagueTableOf(s, l.id).map((r) => [r.clubId, r.pts, r.gf, r.ga])), Object.values(s.players).map((p) => [p.id, p.condition, p.injuredFor, p.current.goals])]);
};

describe('determinism', () => {
  it('the same seed plays out exactly the same way', () => {
    expect(run()).toBe(run());
  });
});

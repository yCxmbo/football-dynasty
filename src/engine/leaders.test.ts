import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { unrestFactor } from './dynamics';
import { newGame } from './game';
import { squadOf } from './index';
import { armbandFor, captainOf, setCaptain, setViceCaptains, strongLeaders, vicesOf } from './leadership';

const game = () => {
  const w = builtinWorld();
  return newGame({ seed: 141, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
};
const ft = (s: ReturnType<typeof game>) => squadOf(s, s.userClubId).filter((p) => p.squad === 'First team');

describe('the captaincy group', () => {
  it('two vice-captains at most, first-team players at the club, not the captain', () => {
    const s = game();
    const [a, b, c] = ft(s).filter((p) => !p.captain);
    expect(setViceCaptains(s, [a.id, b.id, c.id])).toBe('Two vice-captains at most.');
    const cap = captainOf(s, s.userClubId)!;
    setCaptain(s, cap.id);
    expect(setViceCaptains(s, [cap.id])).toBe('He is already the captain.');
    expect(setViceCaptains(s, [a.id, b.id])).toMatch(/^Vice-captains: /);
    expect(vicesOf(s)).toEqual([a.id, b.id]);
  });

  it('when the captain is not playing, the first vice-captain on the pitch wears the armband', () => {
    const s = game();
    const cap = captainOf(s, s.userClubId)!; setCaptain(s, cap.id);
    const [v1, v2] = ft(s).filter((p) => !p.captain);
    setViceCaptains(s, [v1.id, v2.id]);
    expect(armbandFor(s, s.userClubId, [cap.id, v1.id])).toBe(cap.id);
    expect(armbandFor(s, s.userClubId, [v2.id, v1.id])).toBe(v1.id);
    expect(armbandFor(s, s.userClubId, [v2.id])).toBe(v2.id);
  });

  it('strong leaders calm the dressing room; a poor pick upsets a senior player', () => {
    const s = game();
    const players = ft(s);
    const cap = players.find((p) => !p.captain)!;
    setCaptain(s, cap.id);
    const [v1, v2] = players.filter((p) => !p.captain).slice(0, 2);
    for (const p of [cap, v1, v2]) p.attributes.Leadership = 17;
    setViceCaptains(s, [v1.id, v2.id]);
    expect(strongLeaders(s)).toBe(3);
    expect(unrestFactor(s)).toBeCloseTo(0.4);
    for (const p of [cap, v1, v2]) p.attributes.Leadership = 6;
    expect(unrestFactor(s)).toBe(1);
    const kid = players.find((p) => !p.captain && p.age < 21) ?? players.find((p) => !p.captain)!;
    kid.age = 19;
    const senior = players.filter((p) => p.id !== kid.id && !p.captain && p.age >= 28).sort((a, b) => (b.attributes.Leadership ?? 10) - (a.attributes.Leadership ?? 10))[0];
    senior.morale = 'high';
    expect(setViceCaptains(s, [kid.id])).toMatch(/feels overlooked/);
    expect(senior.morale).toBe('ok');
  });
});

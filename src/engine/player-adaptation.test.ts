import { describe, expect, it } from 'vitest';
import { adaptationDevelopmentFactor, adaptationMatchFactor, recordPlayerMove, settlingLoad } from './player-adaptation';
import { noteJoined, squadOf, withSquadIndex } from './index';
import type { GameState, Player } from './types';

const world = () => ({
  experimentalIndependentRollover: true, today: '2026-07-01', players: {},
  clubs: { a: { country: 'eng' }, b: { country: 'esp' }, c: { country: 'esp' } },
} as unknown as GameState);
const player = () => ({ id: 'p1', clubId: 'b', ability: 140, potential: 160 } as Player);

describe('international player adaptation', () => {
  it('starts on the move, decays across dates and does not modify talent', () => {
    const s = world(), p = player();
    recordPlayerMove(s, p, 'a');
    expect(p.adaptation).toEqual({ country: 'esp', joinedOn: '2026-07-01', settlesOn: '2026-09-14' });
    expect(settlingLoad(p, '2026-06-30')).toBe(0);
    expect(settlingLoad(p, '2026-07-01')).toBe(1);
    expect(settlingLoad(p, '2026-07-31')).toBeCloseTo(0.6);
    expect(settlingLoad(p, '2026-09-14')).toBe(0);
    expect(adaptationDevelopmentFactor(p, '2026-07-01')).toBeCloseTo(0.9);
    expect(adaptationMatchFactor([p, player()], '2026-07-01')).toBeCloseTo(0.98);
    expect(adaptationMatchFactor([p], '2026-10-01')).toBe(1);
    expect(p.ability).toBe(140);
    expect(p.potential).toBe(160);
  });

  it('uses proven destination experience rather than nationality', () => {
    const s = world(), p = player();
    p.independentCareer = [{ country: 'esp', apps: 3 } as NonNullable<Player['independentCareer']>[number]];
    recordPlayerMove(s, p, 'a');
    expect(p.adaptation?.settlesOn).toBe('2026-07-31');
  });

  it('does not reset on a domestic move and clears on returning to the parent', () => {
    const s = world(), p = player();
    recordPlayerMove(s, p, 'a');
    const first = p.adaptation;
    s.today = '2026-07-10';
    p.clubId = 'c';
    recordPlayerMove(s, p, 'b');
    expect(p.adaptation).toBe(first);
    p.clubId = 'a';
    recordPlayerMove(s, p, 'c', true);
    expect(p.adaptation).toBeUndefined();
  });

  it('initializes on index maintenance whether or not a squad index exists', () => {
    const s = world(), p = player();
    p.clubId = 'a'; s.players[p.id] = p;
    withSquadIndex(s, () => {
      p.clubId = 'b'; noteJoined(s, p, 'a');
      expect(squadOf(s, 'b')).toEqual([p]);
      expect(squadOf(s, 'a')).toEqual([]);
    });
    expect(p.adaptation?.country).toBe('esp');
    const other = player();
    noteJoined(world(), other, 'a');
    expect(other.adaptation?.country).toBe('esp');
  });

  it('leaves legacy saves, unknown origins and invalid dates neutral', () => {
    const s = world(), p = player();
    s.experimentalIndependentRollover = false;
    recordPlayerMove(s, p, 'a');
    expect(p.adaptation).toBeUndefined();
    s.experimentalIndependentRollover = true;
    recordPlayerMove(s, p, 'unknown');
    expect(p.adaptation).toBeUndefined();
    s.today = 'invalid';
    recordPlayerMove(s, p, 'a');
    expect(adaptationDevelopmentFactor(p, '2026-07-01')).toBe(1);
    expect(adaptationMatchFactor([], '2026-07-01')).toBe(1);
  });
});

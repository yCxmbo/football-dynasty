import { describe, expect, it } from 'vitest';
import { learnRole, learnedRoleFactor, roleKnowledge } from './role-familiarity';
import type { Player } from './types';
const player = () => ({ clubId: 'ash' } as Player);
describe('role familiarity', () => {
  it('is neutral without saved knowledge', () => {
    expect(learnedRoleFactor(undefined, {role:'af',duty:'A'})).toBe(1);
  });
  it('distinguishes duties of the same role', () => {
    const p = player();
    learnRole(p,{role:'fb',duty:'A'},20);
    expect(learnedRoleFactor(roleKnowledge(p),{role:'fb',duty:'A'})).toBeGreaterThan(learnedRoleFactor(roleKnowledge(p),{role:'fb',duty:'D'}));
    expect(learnedRoleFactor(roleKnowledge(p),{role:'af',duty:'A'})).toBe(1);
  });
  it('caps gains and resets on club changes', () => {
    const p = player();
    learnRole(p,{role:'af',duty:'A'},100);
    expect(learnedRoleFactor(roleKnowledge(p),{role:'af',duty:'A'})).toBeCloseTo(1.01);
    p.clubId='other';
    expect(roleKnowledge(p)).toBeUndefined();
  });
});

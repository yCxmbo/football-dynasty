import { describe, expect, it } from 'vitest';
import { learnRole, learnedRoleFactor, roleKnowledge, roleTrainingWeek } from './role-familiarity';
import type { GameState, Player } from './types';
const player = (): Player => ({
  id: 'keeper', clubId: 'ash', name: 'Test Keeper', nationality: 'ENG',
  pos: 'GK', positions: { GK: 'natural' }, age: 25,
  attributes: { 'Natural Fitness': 10 }, ability: 100, potential: 120,
  hidden: { injuryProneness: 10, professionalism: 10, consistency: 10, bigMatches: 10 },
  squad: 'First team', contractType: 'full-time', number: 1,
  wage: 1000, value: 100000, contractEnd: 2030, morale: 'ok',
  condition: 100, injuredFor: 0, suspendedFor: 0, yellowCards: 0,
  career: [], current: { apps: 0, goals: 0, assists: 0, ratingSum: 0 },
});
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
  it('rehearses assigned phase duties with one shared budget',()=>{
    const p=player();
    const s={userClubId:'ash',formation:'4-3-3',lineup:[p.id],training:{week:{Mon:['tactical'],Tue:['tactical']},intensity:'normal',movementFocus:'attack',focus:{}},tactics:{active:0,slots:[{attRoles:[{role:'sk',duty:'S'}],defRoles:[{role:'gk',duty:'D'}]}]}} as unknown as GameState;
    roleTrainingWeek(s,[p]);
    expect(roleKnowledge(p)?.duties['sk:S']).toBeCloseTo(51.6);
    expect(roleKnowledge(p)?.duties['gk:D']).toBeCloseTo(50.4);
    expect(roleKnowledge(p)?.duties['sk:D']).toBeUndefined();
  });
  it('caps gains and resets on club changes', () => {
    const p = player();
    learnRole(p,{role:'af',duty:'A'},100);
    expect(learnedRoleFactor(roleKnowledge(p),{role:'af',duty:'A'})).toBeCloseTo(1.01);
    p.clubId='other';
    expect(roleKnowledge(p)).toBeUndefined();
  });
});

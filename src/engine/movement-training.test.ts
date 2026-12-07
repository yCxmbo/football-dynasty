import { describe, expect, it } from 'vitest';
import { defaultTraining } from './training';
import { movementTrainingPlan, movementTrainingWeek } from './movement-training';
import { playerShapeKnowledge } from './player-familiarity';
import type { GameState, Player } from './types';
const state = () => ({ training: defaultTraining(), formation: '4-3-3', attFormation: '3-4-3', defFormation: '4-1-4-1', userClubId: 'ash' } as GameState);
describe('movement training', () => {
  it('redistributes rather than increases the session budget', () => {
    const s = state(), balanced = movementTrainingPlan(s);
    s.training.movementFocus = 'attack';
    const attack = movementTrainingPlan(s);
    expect(attack[0].gain).toBeGreaterThan(balanced[0].gain);
    expect(attack[1].gain).toBeLessThan(balanced[1].gain);
    expect(attack.reduce((n,p)=>n+p.gain,0)).toBeCloseTo(balanced.reduce((n,p)=>n+p.gain,0));
  });
  it('combines identical phase formations', () => {
    const s = state(); s.attFormation = s.defFormation;
    expect(movementTrainingPlan(s)).toHaveLength(1);
  });
  it('trains fit reserves but not injured players', () => {
    const s = state();
    const p = { clubId: 'ash', squad: 'First team', injuredFor: 0, condition: 100 } as Player;
    const injured = { ...p, injuredFor: 2 };
    movementTrainingWeek(s,[p,injured]);
    expect(playerShapeKnowledge(p,'3-4-3')).toBeGreaterThan(50);
    expect(playerShapeKnowledge(injured,'3-4-3')).toBe(50);
  });
});

import { describe, expect, it } from 'vitest';
import { defaultTraining } from './training';
import { projectedTrainingFatigue, trainingLearningFactor, trainingLoadWeek, individualInjuryWeight } from './training-load';
import type { Player } from './types';
const player = (): Player => ({
  id: 'p', clubId: 'ash', name: 'Test Player', nationality: 'ENG',
  pos: 'CM', positions: { CM: 'natural' }, age: 25,
  attributes: { 'Natural Fitness': 10 }, ability: 100, potential: 120,
  hidden: { injuryProneness: 10, professionalism: 10, consistency: 10, bigMatches: 10 },
  squad: 'First team', contractType: 'full-time', number: 8,
  wage: 1000, value: 100000, contractEnd: 2030, morale: 'ok',
  condition: 100, injuredFor: 0, suspendedFor: 0, yellowCards: 0,
  career: [], current: { apps: 0, goals: 0, assists: 0, ratingSum: 0 },
});
describe('individual training workload',()=>{
  it('keeps legacy learning neutral',()=>expect(trainingLearningFactor(defaultTraining(),player())).toBe(1));
  it('reduces fatigue on light workloads and increases it on heavy workloads',()=>{
    const t=defaultTraining(),p=player(); p.trainingFatigue=30; t.intensity='high';
    t.individualLoad={p:'light'}; const light=projectedTrainingFatigue(t,p);
    t.individualLoad.p='heavy'; expect(projectedTrainingFatigue(t,p)).toBeGreaterThan(light);
  });
  it('penalizes excessive fatigue and allows injured players to recover',()=>{
    const t=defaultTraining(),p=player(); p.trainingFatigue=90;t.intensity='high';t.individualLoad={p:'heavy'};
    trainingLoadWeek(t,[p]);expect(p.condition).toBeLessThan(100);expect(individualInjuryWeight(p)).toBeGreaterThan(10);
    p.injuredFor=2;const before=p.trainingFatigue!;trainingLoadWeek(t,[p]);expect(p.trainingFatigue).toBe(before-8);
  });
  it('reduces learning efficiency as fatigue accumulates',()=>{
    const t=defaultTraining(),p=player();p.trainingFatigue=80;
    expect(trainingLearningFactor(t,p)).toBeCloseTo(0.6);
  });
});

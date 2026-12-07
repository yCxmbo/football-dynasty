import { describe, expect, it } from 'vitest';
import { newGame, squadOf } from './game';
import { DEFAULT_ROUTINES, routineKey, routineKnowledge, routineLearningFactor, learnRoutineKey } from './routines';
import { setPieceTrainingWeek, learnMatchRoutines } from './set-piece-training';
import type { MatchResult } from './types';
describe('set-piece familiarity',()=>{
  it('preserves neutral defaults and remembers individual routine configurations',()=>{
    const r={...DEFAULT_ROUTINES};
    expect(routineLearningFactor(r,'corner')).toBe(1);
    learnRoutineKey(r,'ash',routineKey(r,'corner'),20);
    expect(routineKnowledge(r,'corner','ash')).toBe(70);
    expect(routineLearningFactor(r,'corner')).toBeCloseTo(1.008);
    expect(routineKnowledge({...r,corner:'near'},'corner','ash')).toBe(50);
    expect(routineKnowledge(r,'corner','other')).toBe(50);
    expect(routineKnowledge(r,'corner','ash')).toBe(70);
  });
  it('learns more in the selected training phase and caps knowledge',()=>{
    const s=newGame({seed:91,userClubId:'ash',managerName:'T',currency:'EUR'});
    s.training.setPieceFocus='defence';
    s.training.week.Mon=['setpieces','setpieces'];
    const squad=squadOf(s,'ash');
    setPieceTrainingWeek(s,squad);
    expect(routineKnowledge(s.routines,'cornerDefence','ash')).toBeGreaterThan(routineKnowledge(s.routines,'corner','ash'));
    expect(routineLearningFactor(s.routines,'cornerDefence')).toBeLessThan(1);
    for(let i=0;i<100;i++)setPieceTrainingWeek(s,squad);
    expect(routineKnowledge(s.routines,'cornerDefence','ash')).toBe(100);
  });
  it('learns the routine actually used in a match rather than the current selection',()=>{
    const s=newGame({seed:91,userClubId:'ash',managerName:'T',currency:'EUR'});
    s.routines={...DEFAULT_ROUTINES,corner:'far'};
    const key=routineKey({...DEFAULT_ROUTINES,corner:'near'},'corner');
    const result={analysis:{xg:[],chances:[],routineUsage:[{[key]:8},{}]}} as unknown as MatchResult;
    learnMatchRoutines(s,result,0);
    expect(routineKnowledge(s.routines,'corner','ash')).toBe(50);
    expect(routineKnowledge({...s.routines,corner:'near'},'corner','ash')).toBe(54);
  });
});

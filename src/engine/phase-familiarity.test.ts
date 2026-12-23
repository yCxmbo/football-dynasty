import {describe,it,expect} from 'vitest';
import {phaseKnowledge,learnPhaseShape,phaseShapeKnowledge,phaseReadiness,phaseReadinessFactor} from './phase-familiarity';
import {movementTrainingWeek,phaseTrainingPlan} from './movement-training';
import type {GameState,Player} from './types';
const player=(id='p',extra:Partial<Player>={})=>({id,clubId:'ash',squad:'First team',injuredFor:0,condition:100,...extra}) as Player;
const game=()=>({userClubId:'ash',formation:'4-3-3',attFormation:'4-3-3',defFormation:'4-3-3',training:{week:{Mon:['tactical'],Tue:['tactical']},intensity:'normal',focus:{},movementFocus:'balanced'}} as unknown as GameState);
describe('phase rehearsal',()=>{
  it('keeps same-shape attack and defence separate and redistributes one budget',()=>{
    const s=game(),p=player();s.training.movementFocus='attack';
    const plan=phaseTrainingPlan(s);
    expect(plan[0].gain+plan[1].gain).toBeCloseTo(3);
    movementTrainingWeek(s,[p]);
    expect(phaseShapeKnowledge(phaseKnowledge(p),'attack','4-3-3')).toBeCloseTo(52.4);
    expect(phaseShapeKnowledge(phaseKnowledge(p),'defence','4-3-3')).toBeCloseTo(50.6);
  });
  it('uses actual session fractions and adjusts learning for readiness and fatigue',()=>{
    const s=game(),fit=player('fit'),tired=player('tired',{condition:50,trainingFatigue:80}),injured=player('hurt',{injuredFor:1});
    movementTrainingWeek(s,[fit,tired,injured],.5);
    expect(phaseShapeKnowledge(phaseKnowledge(fit),'attack','4-3-3')).toBeCloseTo(50.75);
    expect(phaseShapeKnowledge(phaseKnowledge(tired),'attack','4-3-3')).toBeLessThan(50.75);
    expect(phaseKnowledge(injured)).toBeUndefined();
  });
  it('caps knowledge, ignores old club data and gives neutral default match strength',()=>{
    const p=player();learnPhaseShape(p,'attack','4-3-3',100);
    expect(phaseReadiness([phaseKnowledge(p),undefined],'attack','4-3-3')).toBe(75);
    expect(phaseReadinessFactor(100)).toBeCloseTo(1.005);
    expect(phaseReadinessFactor(50)).toBe(1);
    p.clubId='other';expect(phaseKnowledge(p)).toBeUndefined();
    learnPhaseShape(p,'defence','4-3-3',4);
    expect(phaseShapeKnowledge(phaseKnowledge(p),'attack','4-3-3')).toBe(50);
  });
});

import {describe,it,expect} from 'vitest';
import {normalizeAutomationPhases,automationFormations,resolvedAutomationPhases,snapshotAutomationPhases,recordAutomationMinute,normalizeAutomationChange,automationResponse,createAutomation,evaluateAutomation,manualAutomation,pauseAutomation,normalizeAutomation,matchingAutomationRule,type AutomationPlan,type AutomationSituation} from './tactical-automation';
import {fixRoles} from './roles';
import {DEFAULT_INSTRUCTIONS} from './instructions';

const plan:AutomationPlan={enabled:true,rules:[{after:60,score:'any',context:'tired',action:'conserve'},{after:70,score:'leading',context:'any',action:'protect'},{after:70,score:'trailing',context:'any',action:'chase'}]};
const situation:AutomationSituation={minute:75,goalDiff:1,condition:85,players:11,opponentPlayers:11};
describe('conditional tactics',()=>{
  it('uses the first eligible rule, inclusive time and score relative to the managed side',()=>{
    expect(matchingAutomationRule(plan,{...situation,minute:69})).toBeNull();
    expect(matchingAutomationRule(plan,{...situation,minute:70})).toBe(1);
    expect(matchingAutomationRule(plan,{...situation,condition:69})).toBe(0);
    expect(matchingAutomationRule(plan,{...situation,condition:70,goalDiff:-1})).toBe(2);
    expect(matchingAutomationRule(plan,{...situation,goalDiff:0})).toBeNull();
  });
  it('restores baseline settings without stacking actions, and does not churn instructions while unchanged',()=>{
    const base={...DEFAULT_INSTRUCTIONS,press:'medium' as const,passing:'short' as const},state=createAutomation(plan,base)!;
    expect(evaluateAutomation(state,situation)?.timeWasting).toBe('slow');
    expect(evaluateAutomation(state,situation)).toBeUndefined();
    const next=evaluateAutomation(state,{...situation,goalDiff:-1});
    expect(next?.mentality).toBe('attacking');expect(next?.line).toBe(base.line);
    expect(evaluateAutomation(state,{...situation,goalDiff:0})).toEqual(base);
    expect(state.active).toBeNull();
    expect(plan.rules.length).toBe(3);
  });
  it('respects opt-in, manual overrides and restored baseline after serialization',()=>{
    const disabled=createAutomation({...plan,enabled:false})!;
    expect(evaluateAutomation(disabled,situation)).toBeUndefined();
    const runtime=createAutomation(plan)!;evaluateAutomation(runtime,situation);
    const saved=structuredClone(runtime);
    expect(pauseAutomation(saved)).toEqual(DEFAULT_INSTRUCTIONS);
    manualAutomation(saved,{...DEFAULT_INSTRUCTIONS,tempo:'fast'});
    expect(evaluateAutomation(saved,situation)).toBeUndefined();
    saved.enabled=true;evaluateAutomation(saved,situation);
    expect(evaluateAutomation(saved,{...situation,goalDiff:0})?.tempo).toBe('fast');
  });
  it('supports custom overrides and preserves settings not named by the rule',()=>{
    const base={...DEFAULT_INSTRUCTIONS,tempo:'slow' as const,passing:'short' as const};
    const p:AutomationPlan={enabled:true,rules:[{after:60,score:'leading',context:'any',action:'custom',change:{tempo:'fast',press:'low',buildUpRoute:'wide'}}]};
    const state=createAutomation(p,base)!;
    const next=evaluateAutomation(state,situation);
    expect(next).toEqual({...base,tempo:'fast',press:'low',buildUpRoute:'wide'});
    expect(evaluateAutomation(state,{...situation,goalDiff:0})).toEqual(base);
    expect(p.rules[0].change).toEqual({tempo:'fast',press:'low',buildUpRoute:'wide'});
    expect(automationResponse({...p.rules[0],change:{}})).toEqual({});
    expect(normalizeAutomationChange({tempo:'invalid'})).toBeUndefined();
    expect(normalizeAutomationChange({unknown:'fast'})).toBeUndefined();
    expect(normalizeAutomation({...p,rules:[{...p.rules[0],change:{press:'invalid'}}]})).toBeUndefined();
    expect(normalizeAutomation({...p,rules:[{...p.rules[0],action:'protect'}]})).toBeUndefined();
  });
  it('records only contiguous active minutes and separates reactivations and manual control',()=>{
    const p:AutomationPlan={enabled:true,rules:[{after:70,score:'leading',context:'any',action:'custom',change:{press:'low'}}]};
    const state=createAutomation(p)!;
    const periods:import('./tactical-automation').AutomationPeriod[]=[];
    const outcome={goalsFor:0,goalsAgainst:0,xgFor:.1,xgAgainst:.2};
    evaluateAutomation(state,situation);
    recordAutomationMinute(periods,state,75,outcome);
    recordAutomationMinute(periods,state,76,{...outcome,goalsFor:1});
    expect(periods).toHaveLength(1);
    expect(periods[0]).toMatchObject({from:75,to:76,goalsFor:1,xgFor:.2,change:{press:'low'}});
    evaluateAutomation(state,{...situation,minute:77,goalDiff:0});recordAutomationMinute(periods,state,77,outcome);
    evaluateAutomation(state,{...situation,minute:78});recordAutomationMinute(periods,state,78,outcome);
    expect(periods).toHaveLength(2);
    manualAutomation(state,DEFAULT_INSTRUCTIONS);recordAutomationMinute(periods,state,79,outcome);
    expect(periods[1].to).toBe(78);
    expect(periods[1].goalsFor).toBe(0);
  });
  it('validates phase formations and slot roles, maps inherited roles and restores serialized baselines',()=>{
    const source={formation:'4-3-3' as const,roles:fixRoles('4-3-3'),defFormation:'4-4-1-1' as const,defRoles:fixRoles('4-4-1-1')};
    const phases={attack:{formation:'3-4-3',roles:[{slot:0,role:'sk',duty:'S'}]},defence:{formation:'5-4-1'}} as const;
    const valid=normalizeAutomationPhases(phases)!;
    expect(valid.attack?.roles?.[0]).toEqual({slot:0,role:'sk',duty:'S'});
    expect(normalizeAutomationPhases({attack:{formation:'bad'}})).toBeUndefined();
    expect(normalizeAutomationPhases({attack:{formation:'3-4-3',roles:[{slot:0,role:'cd',duty:'D'}]}})).toBeUndefined();
    expect(normalizeAutomationPhases({attack:{formation:'3-4-3',roles:[{slot:0,role:'sk',duty:'A'}]}})).toBeUndefined();
    expect(normalizeAutomationPhases({attack:{formation:'3-4-3',roles:[{slot:0,role:'sk',duty:'D'},{slot:0,role:'gk',duty:'D'}]}})).toBeUndefined();
    const p:AutomationPlan={enabled:true,rules:[{after:70,score:'leading',context:'any',action:'protect',phases:valid}]};
    expect(automationFormations(p)).toEqual(['3-4-3','5-4-1']);
    const baseline=snapshotAutomationPhases(source),next=resolvedAutomationPhases(source,baseline,p.rules[0]);
    expect(next.attFormation).toBe('3-4-3');expect(next.attRoles?.[0]).toEqual({role:'sk',duty:'S'});
    expect(next.attRoles).toHaveLength(11);expect(next.defRoles).toHaveLength(11);
    expect(next.defFormation).toBe('5-4-1');
    const restored=resolvedAutomationPhases({...source,...next},JSON.parse(JSON.stringify(baseline)));
    expect(restored).toEqual(baseline);
    expect(source.defFormation).toBe('4-4-1-1');
  });
  it('validates bounds and contextual rules rather than trusting imported values',()=>{
    expect(normalizeAutomation({...plan,rules:[...plan.rules,plan.rules[0]]})).toBeUndefined();
    expect(normalizeAutomation({...plan,rules:[{...plan.rules[0],after:91}]})).toBeUndefined();
    expect(normalizeAutomation({...plan,rules:[{...plan.rules[0],action:'invalid'}]})).toBeUndefined();
    const p:AutomationPlan={enabled:true,rules:[{after:0,score:'any',context:'high-line',action:'counter'},{after:0,score:'any',context:'high-press',action:'bypass'},{after:0,score:'any',context:'outnumbered',action:'conserve'}]};
    expect(matchingAutomationRule(p,{...situation,opponentLine:'high',opponentPress:'high'})).toBe(0);
    expect(matchingAutomationRule(p,{...situation,opponentPress:'high'})).toBe(1);
    expect(matchingAutomationRule(p,{...situation,players:10})).toBe(2);
  });
});

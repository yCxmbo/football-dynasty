import {describe,it,expect} from 'vitest';
import {createAutomation,evaluateAutomation,manualAutomation,pauseAutomation,normalizeAutomation,matchingAutomationRule,type AutomationPlan,type AutomationSituation} from './tactical-automation';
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

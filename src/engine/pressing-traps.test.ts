import {describe,expect,it} from 'vitest';
import {DEFAULT_PRESSING_PLAN,pressingPlanEffects,resolvePressingPlan,normalizePressingPolicy} from './pressing-traps';
const weak={id:'cb',slot:'CB',attrs:{'First Touch':6,Passing:6,Composure:6,Decisions:6},condition:100};
const strong={id:'cm',slot:'CM',attrs:{'First Touch':18,Passing:18,Composure:18,Decisions:18},condition:100};
describe('pressing traps',()=>{
  it('preserves neutral behaviour without a configured plan',()=>{
    expect(pressingPlanEffects(undefined,{}, {},1,[weak])).toEqual({mid:1,def:1,pass:0,fatigue:1});
    expect(pressingPlanEffects(DEFAULT_PRESSING_PLAN,{}, {},1,[weak])).toEqual({mid:1,def:1,pass:0,fatigue:1});
  });
  it('targets relevant zones and weak resistance',()=>{
    const p={...DEFAULT_PRESSING_PLAN,trap:'central' as const};
    expect(pressingPlanEffects(p,{press:'high'},{},1,[weak]).mid).toBeLessThan(pressingPlanEffects(p,{press:'high'},{},1,[strong]).mid);
    expect(pressingPlanEffects({...p,trap:'wide'},{},{},1,[weak]).mid).toBe(1);
  });
  it('ignores absent targets and is less effective against direct passing',()=>{
    const p={...DEFAULT_PRESSING_PLAN,targets:['cb']};
    expect(pressingPlanEffects(p,{},{},1,[strong]).mid).toBe(1);
    expect(pressingPlanEffects(p,{},{passing:'direct'},1,[weak]).mid).toBeGreaterThan(pressingPlanEffects(p,{},{passing:'short'},1,[weak]).mid);
  });
  it('adds fatigue and counter exposure for aggressive high-line traps',()=>{
    const p={...DEFAULT_PRESSING_PLAN,trap:'central' as const,distribution:'force-long' as const,targets:['cb']};
    const result=pressingPlanEffects(p,{press:'high',line:'high'},{passing:'short',onWin:'counter'},.8,[weak]);
    expect(result.fatigue).toBeGreaterThan(1);expect(result.def).toBeLessThan(1);expect(result.pass).toBeLessThan(0);
    expect(result.mid).toBeGreaterThanOrEqual(.955);
  });
});

describe('reusable pressing triggers and commitment',()=>{
  it('holds neutral behaviour without an active trigger or trap',()=>{
    expect(pressingPlanEffects({...DEFAULT_PRESSING_PLAN,commitment:'aggressive'}, {press:'high',line:'high'}, {onWin:'counter'},1,[strong])).toEqual({mid:1,def:1,pass:0,fatigue:1});
  });
  it('distinguishes the opponent flanks and triggers against actual resistance and condition',()=>{
    const left={...weak,slot:'LB'},right={...weak,slot:'RB'};
    const plan={...DEFAULT_PRESSING_PLAN,trap:'left' as const};
    expect(pressingPlanEffects(plan,{press:'high'},{},1,[left]).mid).toBeLessThan(1);
    expect(pressingPlanEffects(plan,{press:'high'},{},1,[right]).mid).toBe(1);
    const poor={...DEFAULT_PRESSING_PLAN,trigger:'poor-control' as const};
    expect(pressingPlanEffects(poor,{},{},1,[weak]).mid).toBeLessThan(1);
    expect(pressingPlanEffects(poor,{},{},1,[strong]).mid).toBe(1);
    const tired={...DEFAULT_PRESSING_PLAN,trigger:'fatigued' as const};
    expect(pressingPlanEffects(tired,{},{},1,[weak]).mid).toBe(1);
    expect(pressingPlanEffects(tired,{},{},1,[{...weak,condition:65}]).mid).toBeLessThan(1);
    const build={...DEFAULT_PRESSING_PLAN,trigger:'short-build-up' as const};
    expect(pressingPlanEffects(build,{},{passing:'short'},1,[weak]).mid).toBeLessThan(1);
    expect(pressingPlanEffects(build,{},{passing:'direct'},1,[weak]).mid).toBe(1);
  });
  it('trades additional pressure for higher fatigue and defensive exposure, within caps',()=>{
    const p={...DEFAULT_PRESSING_PLAN,trap:'central' as const,trigger:'poor-control' as const};
    const own={press:'high' as const,line:'high' as const},opp={onWin:'counter' as const};
    const controlled=pressingPlanEffects({...p,commitment:'controlled'},own,opp,.8,[weak]);
    const aggressive=pressingPlanEffects({...p,commitment:'aggressive'},own,opp,.8,[weak]);
    expect(aggressive.mid).toBeLessThan(controlled.mid);
    expect(aggressive.fatigue).toBeGreaterThan(controlled.fatigue);
    expect(aggressive.def).toBeLessThan(controlled.def);
    expect(aggressive.mid).toBeGreaterThanOrEqual(.955);
    expect(aggressive.def).toBeGreaterThanOrEqual(.975);
  });
  it('resolves tactic defaults separately from explicit fixture overrides and deduplicates targets',()=>{
    const saved={trap:'left' as const,distribution:'force-long' as const,trigger:'fatigued' as const};
    expect(resolvePressingPlan(saved)?.trigger).toBe('fatigued');
    expect(resolvePressingPlan(saved)?.targets).toEqual([]);
    expect(resolvePressingPlan(saved,DEFAULT_PRESSING_PLAN)?.trap).toBe('none');
    expect(resolvePressingPlan(saved,{...DEFAULT_PRESSING_PLAN,targets:['a','a','b','c']})?.targets).toEqual(['a','b']);
    expect(normalizePressingPolicy(undefined).commitment).toBe('balanced');
    expect(resolvePressingPlan()).toBeUndefined();
  });
});

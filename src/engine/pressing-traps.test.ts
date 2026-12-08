import {describe,expect,it} from 'vitest';
import {DEFAULT_PRESSING_PLAN,pressingPlanEffects} from './pressing-traps';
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

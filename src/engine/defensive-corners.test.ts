import { describe, expect, it } from 'vitest';
import { DEFAULT_ROUTINES, defensiveCornerFactor, cornerCounterRisk } from './routines';
const defender={Heading:16,'Jumping Reach':17,Strength:16,Marking:16,Positioning:16,Anticipation:15,Teamwork:15};
const strong=[defender,defender,defender,defender];
describe('defensive corners',()=>{
  it('preserves default corner conversion and counter risk',()=>{
    expect(defensiveCornerFactor(undefined,undefined,strong)).toBe(1);
    expect(defensiveCornerFactor(DEFAULT_ROUTINES,DEFAULT_ROUTINES,strong)).toBe(1);
    expect(cornerCounterRisk(DEFAULT_ROUTINES)).toBe(0);
  });
  it('rewards suitable defenders and distinguishes marking matchups',()=>{
    const zonal={...DEFAULT_ROUTINES,cornerMarking:'zonal' as const};
    expect(defensiveCornerFactor(zonal,{...DEFAULT_ROUTINES,corner:'far'},strong)).toBeLessThan(defensiveCornerFactor(zonal,{...DEFAULT_ROUTINES,corner:'far'},[{}]));
    expect(defensiveCornerFactor(zonal,{...DEFAULT_ROUTINES,corner:'short'},strong)).toBeGreaterThan(defensiveCornerFactor(zonal,{...DEFAULT_ROUTINES,corner:'far'},strong));
    const man={...DEFAULT_ROUTINES,cornerMarking:'man' as const};
    expect(defensiveCornerFactor(man,{...DEFAULT_ROUTINES,corner:'central'},strong)).toBeGreaterThan(defensiveCornerFactor(man,{...DEFAULT_ROUTINES,corner:'far'},strong));
  });
  it('protects the designated post while exposing second balls',()=>{
    const r={...DEFAULT_ROUTINES,cornerPosts:'near' as const};
    expect(defensiveCornerFactor(r,{...DEFAULT_ROUTINES,corner:'near'},strong)).toBeLessThan(1);
    expect(defensiveCornerFactor(r,{...DEFAULT_ROUTINES,corner:'far'},strong)).toBe(1);
    expect(defensiveCornerFactor(r,{...DEFAULT_ROUTINES,corner:'second-ball'},strong)).toBeGreaterThan(1);
  });
  it('trades defensive coverage for a pace-dependent counter chance',()=>{
    expect(defensiveCornerFactor(DEFAULT_ROUTINES,DEFAULT_ROUTINES,strong,true)).toBeGreaterThan(1);
    expect(cornerCounterRisk(DEFAULT_ROUTINES,{Pace:18,Acceleration:18})).toBeGreaterThan(cornerCounterRisk(DEFAULT_ROUTINES,{Pace:8,Acceleration:8}));
    expect(cornerCounterRisk({...DEFAULT_ROUTINES,corner:'short'},{Pace:18,Acceleration:18})).toBe(0);
    expect(cornerCounterRisk({...DEFAULT_ROUTINES,bodies:'more'},{Pace:20,Acceleration:20})).toBeLessThanOrEqual(.018);
  });
});

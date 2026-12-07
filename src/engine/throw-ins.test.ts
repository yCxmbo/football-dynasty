import { describe, expect, it } from 'vitest';
import { DEFAULT_ROUTINES, throwInProfile, throwReceiverWeight } from './routines';
const a={Passing:15,Technique:15,Strength:15,Heading:15,'Jumping Reach':15,Decisions:15,'First Touch':15,Acceleration:15,'Off the Ball':15,Finishing:15};
describe('throw-in strategies',()=>{
  it('leaves default restart chance generation disabled',()=>expect(throwInProfile(undefined,a,a,undefined,[]).shot).toBe(0));
  it('trades possession retention for attacking opportunities',()=>{
    const short=throwInProfile({...DEFAULT_ROUTINES,throwIn:'short'},a,a,undefined,[]);
    const long=throwInProfile({...DEFAULT_ROUTINES,throwIn:'long'},a,a,undefined,[]);
    expect(short.retention).toBeGreaterThan(long.retention);
    expect(long.shot).toBeGreaterThan(short.shot);
  });
  it('reduces retention and chance quality against matching defensive organization',()=>{
    const r={...DEFAULT_ROUTINES,throwIn:'long' as const};
    const neutral=throwInProfile(r,a,a,undefined,[a]);
    const protectedProfile=throwInProfile(r,a,a,{...DEFAULT_ROUTINES,throwDefence:'aerial'},[a]);
    expect(protectedProfile.xg).toBeLessThan(neutral.xg);
    expect(protectedProfile.retention).toBeLessThan(neutral.retention);
  });
  it('weights preferred receivers and bounds generated chance quality',()=>{
    const r={...DEFAULT_ROUTINES,throwIn:'quick' as const,throwTarget:'a'};
    expect(throwReceiverWeight(r,'a',a)).toBe(3*throwReceiverWeight(r,'b',a));
    const p=throwInProfile(r,a,a,undefined,[]);
    expect(p.xg).toBeGreaterThan(0);
    expect(p.xg).toBeLessThanOrEqual(.16);
  });
});

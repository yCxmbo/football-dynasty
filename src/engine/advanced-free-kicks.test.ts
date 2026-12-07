import { describe, expect, it } from 'vitest';
import { DEFAULT_ROUTINES, aerial, freeKickFactor, freeKickRecipientWeight, freeKickExecution, defensiveFreeKickFactor } from './routines';
const attrs={Heading:16,'Jumping Reach':18,Strength:17,'Long Shots':8,Composure:12,Anticipation:15,Positioning:16,Bravery:16,Marking:16,Teamwork:15};
describe('advanced free kicks',()=>{
  it('preserves default conversion modifiers',()=>{
    expect(freeKickFactor(DEFAULT_ROUTINES,aerial([attrs]))).toEqual({direct:1,cross:0});
    expect(defensiveFreeKickFactor(undefined,undefined,[attrs])).toBe(1);
    expect(freeKickRecipientWeight(DEFAULT_ROUTINES,'a',attrs,20)).toBe(20);
  });
  it('routes new routines through a receiver rather than direct shots',()=>{
    for(const fk of ['near','far','short'] as const){
      const f=freeKickFactor({...DEFAULT_ROUTINES,fk},aerial([attrs]));
      expect(f.direct).toBe(0);
      expect(f.cross).toBeGreaterThan(0);
    }
  });
  it('uses different execution attributes and prefers the configured receiver',()=>{
    const r={...DEFAULT_ROUTINES,fk:'short' as const,fkTarget:'a'};
    expect(freeKickExecution(r,attrs)).toBe(8);
    expect(freeKickExecution({...r,fk:'far'},attrs)).toBe(17);
    expect(freeKickRecipientWeight(r,'a',attrs,20)).toBe(3*freeKickRecipientWeight(r,'b',attrs,20));
  });
  it('rewards matching defensive emphasis and penalizes mismatches',()=>{
    for(const [fkDefence,fk] of [['wall','shoot'],['aerial','far'],['short-cover','short']] as const){
      const d={...DEFAULT_ROUTINES,fkDefence};
      expect(defensiveFreeKickFactor(d,{...DEFAULT_ROUTINES,fk},[attrs])).toBeLessThan(1);
      expect(defensiveFreeKickFactor(d,{...DEFAULT_ROUTINES,fk:fk==='short'?'near':'short'},[attrs])).toBeGreaterThan(1);
    }
  });
});

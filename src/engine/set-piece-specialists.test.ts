import { describe, expect, it } from 'vitest';
import { DEFAULT_ROUTINES, SPECIALIST_DUTIES, specialistQuality, specialistReceiverFactor, specialistDefenceFactor, specialistCounterCover } from './routines';
const attrs={Heading:18,'Jumping Reach':18,Strength:16,Positioning:16,Marking:17,Anticipation:16,Pace:16,Tackling:16,Acceleration:16};
const eligible=[{id:'a',attrs},{id:'b',attrs}];
describe('set-piece specialists',()=>{
  it('keeps legacy routines neutral and defines bounded suitability',()=>{
    expect(specialistReceiverFactor(undefined,'a',attrs,'corner')).toBe(1);
    expect(specialistDefenceFactor(DEFAULT_ROUTINES,DEFAULT_ROUTINES,eligible)).toBe(1);
    expect(specialistCounterCover(DEFAULT_ROUTINES,eligible)).toBe(1);
    for(const d of SPECIALIST_DUTIES)expect(specialistQuality(d.id,{})).toBe(10);
  });
  it('rewards matching receivers and discourages selecting the cover player',()=>{
    const r={...DEFAULT_ROUTINES,corner:'near' as const,fk:'near' as const,specialists:{near:'a',cover:'b'}};
    expect(specialistReceiverFactor(r,'a',attrs,'corner')).toBeGreaterThan(2);
    expect(specialistReceiverFactor(r,'a',attrs,'fk')).toBeGreaterThan(2);
    expect(specialistReceiverFactor({...r,corner:'far'},'a',attrs,'corner')).toBe(1);
    expect(specialistReceiverFactor(r,'b',attrs,'corner')).toBe(.2);
  });
  it('only protects a matching guarded post and does not count an absent player',()=>{
    const r={...DEFAULT_ROUTINES,cornerPosts:'near' as const,specialists:{nearGuard:'a'}};
    expect(specialistDefenceFactor(r,{...DEFAULT_ROUTINES,corner:'near'},eligible)).toBeLessThan(1);
    expect(specialistDefenceFactor(r,{...DEFAULT_ROUTINES,corner:'far'},eligible)).toBe(1);
    expect(specialistDefenceFactor(r,{...DEFAULT_ROUTINES,corner:'near'},eligible.slice(1))).toBe(1);
  });
  it('reduces failed-set-piece counter risk only when cover is eligible',()=>{
    const r={...DEFAULT_ROUTINES,specialists:{cover:'a'}};
    expect(specialistCounterCover(r,eligible)).toBeCloseTo(.76);
    expect(specialistCounterCover(r,eligible.slice(1))).toBe(1);
  });
});

import { describe, expect, it } from 'vitest';
import { aerial, cornerFactor, cornerRecipientWeight, cornerExecution, DEFAULT_ROUTINES } from './routines';
const attrs={Heading:16,'Jumping Reach':18,Strength:17,'Long Shots':8,Composure:12,Anticipation:10};
describe('advanced attacking corners',()=>{
  it('preserves default delivery and recipient selection',()=>{
    expect(cornerFactor(DEFAULT_ROUTINES,aerial([attrs]))).toBe(1);
    expect(cornerRecipientWeight(undefined,'a',attrs,32)).toBe(32);
    expect(cornerExecution(DEFAULT_ROUTINES,attrs)).toBe(16);
  });
  it('rewards matching delivery and routine',()=>{
    const air=aerial([attrs]);
    for(const corner of ['near','central'] as const) {
      const r={...DEFAULT_ROUTINES,corner};
      expect(cornerFactor({...r,cornerDelivery:'inswing'},air)).toBeGreaterThan(cornerFactor(r,air));
    }
    for(const corner of ['far','edge','second-ball'] as const){
      const r={...DEFAULT_ROUTINES,corner};
      expect(cornerFactor({...r,cornerDelivery:'outswing'},air)).toBeGreaterThan(cornerFactor(r,air));
    }
  });
  it('weights a preferred receiver without excluding others',()=>{
    const r={...DEFAULT_ROUTINES,cornerTarget:'a'};
    expect(cornerRecipientWeight(r,'a',attrs,20)).toBe(60);
    expect(cornerRecipientWeight(r,'b',attrs,20)).toBe(20);
  });
  it('distinguishes aerial and second-ball execution',()=>{
    expect(cornerExecution({...DEFAULT_ROUTINES,corner:'far'},attrs)).toBe(17);
    expect(cornerExecution({...DEFAULT_ROUTINES,corner:'second-ball'},attrs)).toBe(10);
    expect(cornerRecipientWeight({...DEFAULT_ROUTINES,corner:'second-ball'},'a',{...attrs,'Long Shots':18},20)).toBeGreaterThan(cornerRecipientWeight({...DEFAULT_ROUTINES,corner:'second-ball'},'b',attrs,20));
  });
});

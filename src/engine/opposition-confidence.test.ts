import {describe,expect,it} from 'vitest';
import {confidenceFromEvidence,estimateRange,confidenceLabel} from './opposition-confidence';
const base={assistant:10,scout:10,knowledge:0,matches:0,formationRecords:0,instructionRecords:0,starters:11};
describe('opposition scouting confidence',()=>{
  it('improves with staff and scouting knowledge',()=>{
    const a=confidenceFromEvidence(base),b=confidenceFromEvidence({...base,assistant:20,scout:20,knowledge:100});
    expect(b.lineup).toBeGreaterThan(a.lineup);expect(b.attributes).toBeGreaterThan(a.attributes);
  });
  it('distinguishes recorded formations from detailed instructions',()=>{
    const a=confidenceFromEvidence({...base,matches:10,formationRecords:10});
    const b=confidenceFromEvidence({...base,matches:10,formationRecords:10,instructionRecords:10});
    expect(a.lineup).toBe(b.lineup);expect(b.tactics).toBeGreaterThan(a.tactics);
    expect(b.tactics).toBeLessThanOrEqual(95);
  });
  it('accounts for missing lineup slots and bounded uncertainty ranges',()=>{
    expect(confidenceFromEvidence({...base,starters:5}).lineup).toBeLessThan(confidenceFromEvidence(base).lineup);
    expect(estimateRange(10,90)).toBe('9–11');
    expect(estimateRange(10,0)).toBe('5–15');
    expect(estimateRange(1,0)).toBe('1–6');
    expect(estimateRange(null,50)).toBe('—');
    expect(confidenceLabel(30)).toBe('Limited');
  });
});

import {describe,expect,it} from 'vitest';
import {compareCapabilities,tacticalExposure,type CapabilityPlayer} from './opposition-capabilities';
const player=(slot:string,attributes:Record<string,number>,condition=100):CapabilityPlayer=>({slot,p:{attributes,condition}});
describe('opposition capabilities',()=>{
  it('compares relevant positions and excludes goalkeepers from aerial scoring',()=>{
    const a=[player('CB',{Heading:18,'Jumping Reach':18,Strength:18}),player('GK',{Heading:1,'Jumping Reach':1,Strength:1})];
    const b=[player('ST',{Heading:12,'Jumping Reach':12,Strength:12})];
    const r=compareCapabilities(a,b).find(c=>c.id==='aerial')!;
    expect(r.ours).toBe(18);expect(r.theirs).toBe(12);expect(r.edge).toBe(6);expect(r.ourSample).toBe(1);
  });
  it('shows missing positional samples as unknown rather than zero',()=>{
    const r=compareCapabilities([player('ST',{})],[]).find(c=>c.id==='control')!;
    expect(r.ours).toBeNull();expect(r.theirs).toBeNull();expect(r.edge).toBeNull();
  });
  it('accounts for fitness and uses the top two delivery specialists',()=>{
    const a=[player('ST',{Corners:18,'Free Kicks':18},50),player('CM',{Corners:16,'Free Kicks':16}),player('CB',{Corners:2,'Free Kicks':2})];
    const b=a.map(x=>({...x,p:{...x.p,condition:100}}));
    const r=compareCapabilities(a,b);
    expect(r.find(c=>c.id==='transition')!.edge).toBeLessThan(0);
    const d=r.find(c=>c.id==='delivery')!;expect(d.ours).toBe(17);expect(d.ourSample).toBe(2);
  });
  it('describes tactical risks only when forecast instructions support them',()=>{
    expect(tacticalExposure(undefined)).toEqual([]);
    expect(tacticalExposure({line:'high',press:'high',onLoss:'counterpress'})).toHaveLength(2);
    expect(tacticalExposure({block:'low',onWin:'counter'})).toHaveLength(2);
  });
});

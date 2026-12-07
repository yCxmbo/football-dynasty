import { describe, expect, it } from 'vitest';
import { STYLE_PRESETS } from './tactics';
import { presetProfile, comparePresets } from './preset-comparison';
const style=(id:string)=>STYLE_PRESETS.find(p=>p.id===id)!;
describe('preset comparison',()=>{
  it('returns finite positive modifiers for all styles against all opponents',()=>{
    for(const a of STYLE_PRESETS) for(const b of STYLE_PRESETS)
      expect(Object.values(presetProfile(a,b)).every(v=>Number.isFinite(v)&&v>0)).toBe(true);
  });
  it('shows identical profiles for identical styles against a shared opponent',()=>{
    const r=comparePresets(style('gegenpress'),style('gegenpress'),style('block'));
    expect(r.left).toEqual(r.right);
  });
  it('reflects pressing demands and opponent-dependent attacking effects',()=>{
    expect(presetProfile(style('gegenpress')).fatigue).toBeGreaterThan(presetProfile(style('block')).fatigue);
    expect(presetProfile(style('route-one'),style('gegenpress')).attack).toBeGreaterThan(presetProfile(style('route-one')).attack);
  });
  it('preserves the profiles when comparison order is reversed',()=>{
    const a=style('tiki-taka'),b=style('route-one'),o=style('press');
    const first=comparePresets(a,b,o),second=comparePresets(b,a,o);
    expect(first.left).toEqual(second.right);
    expect(first.right).toEqual(second.left);
  });
});

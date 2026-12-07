import { describe, expect, it } from 'vitest';
import { STYLE_PRESETS } from './tactics';
import { browsePresets, presetCategory, presetRequirements } from './preset-browser';
import type { PresetAssessment } from './preset-suitability';
const items:PresetAssessment[]=STYLE_PRESETS.map((preset,i)=>({preset,score:50+i,position:80,roles:70,readiness:80,familiarity:50,depth:60,xi:[]}));
describe('tactical style browser',()=>{
  it('filters by category and case-insensitive search',()=>{
    expect(browsePresets(items,'Pressing',' GEGEN ','fit').map(a=>a.preset.id)).toEqual(['gegenpress']);
    expect(browsePresets(items,'Defensive','gegen','fit')).toEqual([]);
    expect(browsePresets(items,'All','4-4-2','fit').length).toBeGreaterThan(0);
  });
  it('sorts without mutating input',()=>{
    const original=items.map(a=>a.preset.id);
    const ranked=browsePresets(items,'All','','fit');
    expect(ranked[0].score).toBe(Math.max(...items.map(a=>a.score)));
    const named=browsePresets(items,'All','','name');
    expect(named.map(a=>a.preset.name)).toEqual(items.map(a=>a.preset.name).sort((a,b)=>a.localeCompare(b)));
    expect(items.map(a=>a.preset.id)).toEqual(original);
  });
  it('derives five unique requirements for each preset and prioritizes pressing fitness',()=>{
    for(const p of STYLE_PRESETS) {
      expect(new Set(presetRequirements(p)).size).toBe(5);
    }
    const press=STYLE_PRESETS.find(p=>p.id==='gegenpress')!;
    expect(presetCategory(press)).toBe('Pressing');
    expect(presetRequirements(press)).toEqual(expect.arrayContaining(['Stamina','Work Rate']));
  });
});

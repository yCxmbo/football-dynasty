import { describe, expect, it } from 'vitest';
import { STYLE_PRESETS, presetTactic, loadPreset, switchTactic } from './tactics';
import { FORMATIONS, slotsOf } from './match';
import { ROLE_BY_ID } from './roles';
import { INSTRUCTION_OPTIONS, instructionEffects } from './instructions';
import { newGame } from './game';
const ids = ['gegenpress','tiki-taka','vertical-tiki','route-one','catenaccio','fluid-counter','total-football'];
describe('advanced tactical presets',()=>{
  it('keeps existing identifiers and adds seven distinct styles',()=>{
    expect(new Set(STYLE_PRESETS.map(p=>p.id)).size).toBe(STYLE_PRESETS.length);
    expect(STYLE_PRESETS.map(p=>p.id)).toEqual(expect.arrayContaining([...ids,'press','possession','counter','wings','direct','block','balanced']));
  });
  it('uses valid explicit roles, duties, shapes and instructions',()=>{
    for(const id of ids){
      const p=STYLE_PRESETS.find(x=>x.id===id)!;
      for(const f of [p.formation,p.attFormation,p.defFormation]) if(f) expect(FORMATIONS[f]).toHaveLength(11);
      for(const [slot,roles] of Object.entries(p.roles)){
        expect(slotsOf(p.formation)).toContain(slot);
        for(const [role,duty] of roles ?? []){
          expect(ROLE_BY_ID[role].slots).toContain(slot);
          expect(ROLE_BY_ID[role].duties).toContain(duty);
        }
      }
      const t=presetTactic(p);
      expect(t.roles).toHaveLength(11);
      for(const o of INSTRUCTION_OPTIONS) expect(o.options.map(x=>x.value)).toContain(t.instr[o.key]);
      expect(Object.values(instructionEffects(t.instr)).every(Number.isFinite)).toBe(true);
    }
  });
  it('persists and restores the attacking and defensive shape when switching slots',()=>{
    const s=newGame({seed:91,userClubId:'ash',managerName:'T',currency:'EUR'});
    loadPreset(s,'gegenpress');
    expect(s.attFormation).toBe('3-4-3');
    expect(s.defFormation).toBe('4-1-4-1');
    switchTactic(s,1);
    switchTactic(s,0);
    expect(s.attFormation).toBe('3-4-3');
    loadPreset(s,'route-one');
    expect(s.attFormation).toBeUndefined();
    expect(s.defFormation).toBeUndefined();
  });
});

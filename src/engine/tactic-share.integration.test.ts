import {describe,it,expect} from 'vitest';
import {newGame} from './game';
import {createCustomFormation,slotsOf,layoutOf} from './match';
import {fixRoles} from './roles';
import {DEFAULT_INSTRUCTIONS} from './instructions';
import {exportTactic,readTactic} from './tactic-share';
import {importTactic} from './tactic-import';
import {tacticsOf,MAX_TACTICS,switchTactic,removeCustomFormation} from './tactics';

describe('tactic sharing in careers',()=>{
  it('adds a new tactic atomically, registers its embedded shape and leaves the active XI unchanged until switched',()=>{
    const s=newGame({seed:141,userClubId:'ash',managerName:'Test',currency:'EUR'}),ts=tacticsOf(s),formation=createCustomFormation('Shared shape',slotsOf('4-3-3'),layoutOf('4-3-3'))!;
    const phase=createCustomFormation('Conditional shape',slotsOf('5-4-1'),layoutOf('5-4-1'))!;
    const text=exportTactic({name:ts.slots[0].name,formation,roles:fixRoles(formation),instr:{...DEFAULT_INSTRUCTIONS,tempo:'fast'},fam:100,lineup:['foreign'],automation:{enabled:true,rules:[{after:65,score:'trailing',context:'any',action:'custom',change:{press:'low',tempo:'fast'},phases:{base:{formation:phase},defence:{formation:phase}}}]}});
    const invalid=JSON.parse(text);invalid.plan.automation.rules[0].change.press='invalid';
    expect(readTactic(JSON.stringify(invalid))).toBeUndefined();
    const before=[...s.lineup],active=ts.active;
    expect(importTactic(s,text)).toBe(true);
    expect(ts.active).toBe(active);expect(s.lineup).toEqual(before);
    expect(ts.customFormations).toContain(formation);expect(ts.customFormations).toContain(phase);expect(removeCustomFormation(s,phase)).toBe(false);
    const imported=ts.slots[ts.slots.length-1];
    expect(imported.name).not.toBe(ts.slots[0].name);expect(imported.fam).toBe(30);expect(imported.lineup).toBeUndefined();expect(imported.automation).toEqual({enabled:false,rules:[{after:65,score:'trailing',context:'any',action:'custom',change:{press:'low',tempo:'fast'},phases:{base:{formation:phase},defence:{formation:phase}}}]});
    switchTactic(s,ts.slots.length-1);expect(s.formation).toBe(formation);expect(s.instructions?.tempo).toBe('fast');expect(s.lineup).not.toContain('foreign');
    while(ts.slots.length<MAX_TACTICS)expect(importTactic(s,text)).toBe(true);
    const saved=JSON.stringify(ts);expect(importTactic(s,text)).toBe(false);expect(JSON.stringify(ts)).toBe(saved);
  });
});

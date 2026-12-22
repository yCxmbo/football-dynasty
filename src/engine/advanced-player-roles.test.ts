import {describe,expect,it} from 'vitest';
import {ROLE_BY_ID,rolesFor,fixRoles,compatibleInstructions,individualInstructionConflicts,slotShape,instrEffect,playerInstructionAllowed,type SlotRole} from './roles';
import {roleMovement} from './role-movement';

const roles=['scb','td','prp','lam','cw','sof'];
describe('advanced roles and individual instructions',()=>{
  it('defines six compatible roles with nonnegative normalized unit contributions for every duty',()=>{
    for(const id of roles){
      const def=ROLE_BY_ID[id];
      expect(def).toBeTruthy();
      for(const slot of def.slots)expect(rolesFor(slot).some(r=>r.id===id)).toBe(true);
      for(const duty of def.duties){
        const w=slotShape({role:id,duty}).w;
        expect(w.every(v=>v>=0)).toBe(true);
        expect(w.reduce((a,b)=>a+b,0)).toBeCloseTo(1,8);
      }
    }
    const rs=fixRoles('4-2-3-1');rs[2]={role:'scb',duty:'S'};rs[5]={role:'prp',duty:'D'};rs[10]={role:'sof',duty:'A'};
    const fixed=fixRoles('4-2-3-1',rs);
    expect(fixed[2].role).toBe('scb');expect(fixed[5].role).toBe('prp');expect(fixed[10].duty).toBe('S');
  });
  it('validates new instructions without changing legacy compatible choices',()=>{
    expect(compatibleInstructions('prp',{mentality:'cautious',marking:'screen',receive:'feet'})).toEqual({mentality:'cautious',marking:'screen',receive:'feet'});
    expect(compatibleInstructions('gk',{mentality:'proactive',marking:'tight',receive:'space',pass:'safer'})).toEqual({pass:'safer'});
    expect(playerInstructionAllowed('af','marking')).toBe(false);
    expect(compatibleInstructions('anc',{receive:'space',marking:'screen',press:'less'})).toEqual({marking:'screen',press:'less'});
    expect(fixRoles('4-3-3',fixRoles('4-3-3'))).toEqual(fixRoles('4-3-3'));
  });
  it('changes individual risk, weights and scoring without altering the chosen duty',()=>{
    const role:SlotRole={role:'lam',duty:'S'};
    const neutral=slotShape(role),cautious=slotShape({...role,pi:{mentality:'cautious'}}),proactive=slotShape({...role,pi:{mentality:'proactive'}});
    expect(cautious.w[0]).toBeGreaterThan(neutral.w[0]);expect(proactive.w[2]).toBeGreaterThan(neutral.w[2]);
    expect(cautious.scorer).toBeLessThan(neutral.scorer);expect(proactive.scorer).toBeGreaterThan(neutral.scorer);
    expect(slotShape(role)).toEqual(neutral);
    for(const result of [cautious,proactive])expect(result.w.reduce((a,b)=>a+b,0)).toBeCloseTo(1,8);
  });
  it('applies skill-dependent marking and receiving effects with costs',()=>{
    const weak={Marking:5,Tackling:5,'Off the Ball':5,Acceleration:5};
    const strong={Marking:18,Tackling:18,'Off the Ball':18,Acceleration:18};
    expect(instrEffect({marking:'tight'},strong).def).toBeGreaterThan(instrEffect({marking:'tight'},weak).def);
    expect(instrEffect({receive:'space'},strong).att).toBeGreaterThan(instrEffect({receive:'space'},weak).att);
    expect(instrEffect({receive:'space'},strong).mid).toBeLessThan(1);
    expect(instrEffect({marking:'screen'},strong).att).toBeLessThan(1);
    expect(instrEffect(undefined,strong)).toEqual({def:1,mid:1,att:1});
  });
  it('identifies conflicting instructions without silently modifying them',()=>{
    const pi={mentality:'cautious',move:'forward',marking:'tight',roam:'yes'} as const;
    expect(individualInstructionConflicts(pi)).toEqual(['risk-movement','mark-roam']);
    expect(individualInstructionConflicts({mentality:'proactive',move:'forward'})).toEqual([]);
    expect(individualInstructionConflicts()).toEqual([]);
    expect(pi.move).toBe('forward');
  });
  it('connects new space-opening and supporting roles to existing movement effects',()=>{
    expect(roleMovement([{role:'sof',duty:'S'},{role:'lam',duty:'A'}]).attack).toBeGreaterThan(1);
    expect(roleMovement([{role:'iwb',duty:'S'},{role:'cw',duty:'S'}]).midfield).toBeGreaterThan(1);
  });
});

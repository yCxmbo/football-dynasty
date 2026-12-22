import { describe, expect, it } from 'vitest';
import { analyseTacticalPhase } from './tactical-analysis';
import { BUILTIN_FORMATIONS, createCustomFormation, layoutOf, shapeMap, slotsOf } from './match';
import { fixRoles } from './roles';

const xi=Array.from({length:11},(_,i)=>({id:'p'+i,name:'Player '+i,attributes:{Passing:12,Vision:12,'First Touch':12}}));
const shape={formation:'4-2-3-1' as const};
describe('phase-aware tactical analysis',()=>{
  it('creates at most two forward outlets per occupied sender within the passing range',()=>{
    const a=analyseTacticalPhase(shape,'attack',xi,{passing:'short'});
    expect(a.passes.length).toBeGreaterThan(0);
    for(const l of a.passes){
      expect(a.layout[l.from][1]-a.layout[l.to][1]).toBeGreaterThanOrEqual(5);
      expect(l.distance).toBeLessThanOrEqual(37);
      expect(l.score).toBeGreaterThanOrEqual(0);expect(l.score).toBeLessThanOrEqual(1);
      expect(a.passes.filter(v=>v.from===l.from).length).toBeLessThanOrEqual(2);
    }
    const direct=analyseTacticalPhase(shape,'attack',xi,{passing:'direct'});
    expect(direct.passes.some(l=>l.distance>37)).toBe(true);
  });
  it('never invents players or links in empty slots',()=>{
    const partial=xi.map((p,i)=>i===1||i===7?undefined:p);
    const a=analyseTacticalPhase(shape,'attack',partial);
    expect(a.active.length).toBe(9);
    expect(a.passes.some(l=>[1,7].includes(l.from)||[1,7].includes(l.to))).toBe(false);
    expect(a.attackLanes.left).toBe(0);
    const empty=analyseTacticalPhase(shape,'attack',[]);
    expect(empty.fit).toBe(0);expect(empty.passes.length).toBe(0);
  });
  it('uses phase slot mapping without changing the lineup or transferring identities',()=>{
    const attFormation='3-4-3' as const, defFormation='5-4-1' as const;
    const s={...shape,attFormation,defFormation};
    for(const phase of ['attack','defence'] as const){
      const a=analyseTacticalPhase(s,phase,xi);
      const map=shapeMap(s.formation,a.formation);
      for(let i=0;i<xi.length;i++)expect(a.players[map[i]]?.id).toBe(xi[i].id);
    }
    expect(xi[0].id).toBe('p0');
  });
  it('uses defensive roles and deeper positions for lane coverage',()=>{
    const roles=fixRoles(shape.formation);
    roles[5]={role:'anc',duty:'D'};roles[6]={role:'hb',duty:'D'};
    const s={...shape,defRoles:roles};
    const a=analyseTacticalPhase(s,'defence',xi);
    expect(a.cover.includes(5)).toBe(true);expect(a.cover.includes(6)).toBe(true);
    expect(a.cover.includes(0)).toBe(false);expect(a.passes.length).toBe(0);
    const noScreen=fixRoles(shape.formation,roles);noScreen[5]={role:'sv',duty:'A'};noScreen[6]={role:'sv',duty:'A'};
    const b=analyseTacticalPhase({...shape,defRoles:noScreen},'defence',xi);
    expect(b.cover.length).toBeLessThan(a.cover.length);
  });
  it('uses passing technique and receiving ability to score projected outlets',()=>{
    const low=xi.map(p=>({...p,attributes:{Passing:2,Vision:2,'First Touch':2}}));
    const high=xi.map(p=>({...p,attributes:{Passing:19,Vision:19,'First Touch':19}}));
    const a=analyseTacticalPhase(shape,'attack',low),b=analyseTacticalPhase(shape,'attack',high);
    expect(b.passes[0].score).toBeGreaterThan(a.passes[0].score);
  });
  it('works for all built-in and serialized custom shapes',()=>{
    const layout=layoutOf('4-2-3-1').map(([x,y],i):[number,number]=>[i===1?x+3:x,y]);
    const custom=createCustomFormation('Asymmetric shape',slotsOf('4-2-3-1'),layout)!;
    expect(custom).toBeTruthy();
    for(const formation of [...BUILTIN_FORMATIONS,custom]){
      const a=analyseTacticalPhase({formation},'attack',xi),b=analyseTacticalPhase({formation},'defence',xi);
      expect(a.active.length).toBe(11);expect(a.reachableAdvanced.length+a.unreachableAdvanced.length).toBe(a.advanced.length);
      expect(Object.values(b.defenceLanes).reduce((sum,n)=>sum+n,0)).toBe(b.cover.length);
      expect(a.fit).toBeLessThanOrEqual(5);
    }
  });
});

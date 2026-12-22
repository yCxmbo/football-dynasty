import {describe,expect,it} from 'vitest';
import {fixRoles} from './roles';
import { BUILTIN_FORMATIONS, shapeMap } from './match';
import {normalizeMovementPolicy,positionalMovement} from './positional-movement';

const formation='4-2-3-1' as const;
const xi=Array.from({length:11},(_,i)=>'p'+i);
const base=()=>{const roles=fixRoles(formation);roles[1]={role:'fb',duty:'A'};roles[4]={role:'fb',duty:'D'};roles[7]={role:'w',duty:'S'};roles[9]={role:'w',duty:'S'};roles[8]={role:'am',duty:'S'};roles[10]={role:'af',duty:'A'};return {formation,roles};};
const plan=normalizeMovementPolicy();
describe('positional movement planning',()=>{
  it('requires a compatible same-side partner and an occupied slot',()=>{
    const t=base();t.roles[9]={role:'if',duty:'A'};
    expect(positionalMovement(t,xi,plan).links).toHaveLength(0);
    t.roles[7]={role:'if',duty:'A'};
    expect(positionalMovement(t,xi,plan).links[0]).toMatchObject({from:1,to:7,kind:'overlap'});
    expect(positionalMovement(t,xi,{...plan,left:'hold'}).links).toHaveLength(0);
    expect(positionalMovement(t,xi.map((id,i)=>i===7?null:id),plan).links).toHaveLength(0);
  });
  it('distinguishes underlapping attack from inverted support',()=>{
    const t=base();t.roles[1]={role:'iwb',duty:'A'};
    expect(positionalMovement(t,xi,{...plan,left:'underlap'}).links[0]?.kind).toBe('underlap');
    expect(positionalMovement(t,xi,{...plan,left:'overlap'}).links).toHaveLength(0);
    t.roles[1]={role:'ifb',duty:'D'};
    expect(positionalMovement(t,xi,plan).links[0]?.kind).toBe('inversion');
  });
  it('uses explicit possession phase roles and maps player identity to phase slots',()=>{
    const t=base(),attFormation='4-3-3 DM' as const,attRoles=fixRoles(attFormation);
    attRoles[1]={role:'fb',duty:'A'};attRoles[8]={role:'if',duty:'A'};
    const result=positionalMovement({...t,attFormation,attRoles},xi,plan);
    const map=shapeMap(formation,attFormation);
    expect(result.links).toContainEqual(expect.objectContaining({from:1,to:8,kind:'overlap'}));
    expect(result.ids[8]).toBe(xi[map.indexOf(8)]);
  });
  it('rewards familiar drop-and-run partners, and not unrelated shared minutes',()=>{
    const t=base();t.roles[10]={role:'f9',duty:'S'};t.roles[8]={role:'ss',duty:'A'};
    const fresh=positionalMovement(t,xi,plan);
    const familiar=positionalMovement(t,xi,plan,{p8:{p10:900},p10:{p8:900}});
    expect(fresh.links).toContainEqual(expect.objectContaining({from:10,to:8,kind:'drop-run'}));
    expect(familiar.attack).toBeGreaterThan(fresh.attack);
    expect(positionalMovement(t,xi,plan,{p8:{p10:900}}).attack).toBe(fresh.attack);
  });
  it('penalizes uncovered forward runs and models a secure versus committed tradeoff',()=>{
    const t=base();t.roles[4]={role:'fb',duty:'A'};t.roles[7]={role:'if',duty:'A'};t.roles[9]={role:'if',duty:'A'};
    t.roles[5]={role:'dm',duty:'S'};t.roles[6]={role:'dm',duty:'S'};
    const secure=positionalMovement(t,xi,{...plan,restDefence:'secure'}), commit=positionalMovement(t,xi,{...plan,restDefence:'commit'});
    expect(secure.transitionDefence).toBeGreaterThan(commit.transitionDefence);
    expect(commit.attack).toBeGreaterThan(secure.attack);
    t.roles[5]={role:'anc',duty:'D'};t.roles[6]={role:'hb',duty:'D'};
    expect(positionalMovement(t,xi,plan).transitionDefence).toBe(1);
  });
  it('keeps all built-in layouts within safety caps and normalizes missing fields',()=>{
    expect(normalizeMovementPolicy({left:'overlap'})).toEqual({left:'overlap',right:'auto',restDefence:'balanced'});
    for(const formation of BUILTIN_FORMATIONS){
      const r=positionalMovement({formation},xi,plan);
      expect(r.attack).toBeGreaterThanOrEqual(1);expect(r.attack).toBeLessThanOrEqual(1.025);
      expect(r.midfield).toBeLessThanOrEqual(1.018);expect(r.transitionDefence).toBeGreaterThanOrEqual(.96);
    }
  });
});

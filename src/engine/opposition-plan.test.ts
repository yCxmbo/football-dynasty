import {describe,it,expect} from 'vitest';
import {setFixtureOppInstruction,fixtureOppositionInstructions,saveOpponentPlan,loadOpponentPlan,deleteOpponentPlan,clearFixtureOppInstructions,oppositionInstructionEffects,oppositionScorerFactor} from './opposition-plan';
import type {Fixture,GameState} from './types';
const fixture=(id:string,homeId='us',awayId='them')=>({id,homeId,awayId,comp:'league'} as Fixture);
function state(){return {userClubId:'us',players:Object.fromEntries(['a','b','c','keeper','other'].map(id=>[id,{id,clubId:id==='other'?'other':'them',pos:id==='keeper'?'GK':'CB'}]))} as unknown as GameState;}
describe('opposition preparation',()=>{
  it('migrates legacy marking and preserves focus; enforces scope and cap',()=>{
    const s=state(),f=fixture('1');s.matchPrep={fixtureId:'1',mark:'a',focus:'def'};
    expect(fixtureOppositionInstructions(s,f)).toEqual({a:'tight'});
    expect(setFixtureOppInstruction(s,f,'b','close')).toBe(true);
    expect(s.matchPrep.mark).toBeUndefined();
    expect(s.matchPrep.focus).toBe('def');
    expect(setFixtureOppInstruction(s,f,'c','foot')).toBe(false);
    expect(setFixtureOppInstruction(s,f,'keeper','tight')).toBe(false);
    expect(setFixtureOppInstruction(s,f,'other','tight')).toBe(false);
    expect(fixtureOppositionInstructions(s,fixture('2'))).toEqual({});
    expect(setFixtureOppInstruction(s,f,'a',null)).toBe(true);
    expect(setFixtureOppInstruction(s,f,'c','exploit')).toBe(true);
  });
  it('recalls only valid targets, explicitly and for the same managed club and opponent',()=>{
    const s=state(),f=fixture('1'),next=fixture('2','them','us');
    setFixtureOppInstruction(s,f,'a','close');setFixtureOppInstruction(s,f,'b','tight');
    expect(saveOpponentPlan(s,f)).toBe(true);
    expect(fixtureOppositionInstructions(s,next)).toEqual({});
    s.players.a.clubId='other';
    expect(loadOpponentPlan(s,next)).toBe(true);
    expect(fixtureOppositionInstructions(s,next)).toEqual({b:'tight'});
    expect(loadOpponentPlan(s,fixture('3','us','other'))).toBe(false);
    s.userClubId='new';expect(loadOpponentPlan(s,fixture('4','new','them'))).toBe(false);
    s.userClubId='us';expect(deleteOpponentPlan(s,next)).toBe(true);
    expect(fixtureOppositionInstructions(s,next)).toEqual({b:'tight'});
    expect(clearFixtureOppInstructions(s,next)).toBe(true);
    expect(fixtureOppositionInstructions(s,next)).toEqual({});
  });
  it('applies bounded pressure, defensive matchup effects and marking only to active targets',()=>{
    const weak={id:'a',slot:'CM',defSlot:'CB',attrs:{Marking:3,Tackling:3,Positioning:3,Decisions:3,'First Touch':3,Composure:3,Passing:3},condition:65};
    const strong={...weak,attrs:Object.fromEntries(Object.keys(weak.attrs).map(k=>[k,19]))};
    const neutral=oppositionInstructionEffects({a:'close'},[],1);
    expect(neutral).toEqual(oppositionInstructionEffects(undefined,[weak],1));
    const press=oppositionInstructionEffects({a:'close'},[weak],1);
    expect(press.oppPass).toBeLessThan(oppositionInstructionEffects({a:'close'},[strong],1).oppPass);
    expect(press.fatigue).toBeGreaterThan(1);expect(press.fouls).toBeGreaterThan(1);
    expect(oppositionInstructionEffects({a:'tight'},[weak],1).ownDefence).toBeLessThan(1);
    expect(oppositionInstructionEffects({a:'exploit'},[weak],1).ownAttack).toBeGreaterThan(1);
    expect(oppositionInstructionEffects({a:'exploit'},[strong],1).ownAttack).toBeLessThan(1);
    expect(oppositionScorerFactor('foot',{Technique:4})).toBeLessThan(oppositionScorerFactor('foot',{Technique:19}));
  });
});

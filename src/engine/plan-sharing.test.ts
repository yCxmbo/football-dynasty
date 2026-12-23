import {describe,it,expect} from 'vitest';
import {exportTactic,readTactic} from './tactic-share';
import {exportSetPieces,readSetPieces,importSetPieces,resolveSharedSetPieces} from './set-piece-share';
import {createCustomFormation,slotsOf,layoutOf,shapeMap} from './match';
import {fixRoles} from './roles';
import {DEFAULT_INSTRUCTIONS} from './instructions';
import {DEFAULT_ROUTINES,enableRestartVariant,type Routines} from './routines';
import type {Tactic} from './tactics';
import type {GameState} from './types';
import {SHARE_LIMIT} from './share-format';
import {setPiecePlans,SET_PIECE_PLAN_LIMIT} from './set-piece-library';

const context=(prefix:string)=>({userClubId:prefix,formation:'4-3-3',lineup:Array.from({length:11},(_,i)=>prefix+'player'+i),players:Object.fromEntries(Array.from({length:11},(_,i)=>[prefix+'player'+i,{clubId:prefix,pos:i===0?'GK':'CB'}]))}) as unknown as GameState;
const tactic=():Tactic=>{
  const formation=createCustomFormation('Shared shape',slotsOf('4-3-3'),layoutOf('4-3-3'))!;
  return {name:'Press',formation,attFormation:'4-2-3-1',roles:fixRoles(formation),attRoles:fixRoles('4-2-3-1'),instr:{...DEFAULT_INSTRUCTIONS,tempo:'fast'},movement:{left:'overlap',right:'hold',restDefence:'secure'},pressing:{trap:'wide',distribution:'force-long'},lineup:['private-player'],bench:['private-bench'],fam:99};
};
describe('portable tactical plans',()=>{
  it('round trips self-contained formations, phase roles, instructions and policies without career fields',()=>{
    const t=tactic(),text=exportTactic(t),p=readTactic(text)!;
    expect(p.formation).toBe(t.formation);expect(p.attFormation).toBe(t.attFormation);expect(p.attRoles).toEqual(t.attRoles);
    expect(p.instr.tempo).toBe('fast');expect(p.movement).toEqual(t.movement);expect(p.pressing?.trap).toBe('wide');
    expect(text.includes('private-player')).toBe(false);expect(text.includes('private-bench')).toBe(false);
    expect('fam' in p).toBe(false);expect('lineup' in p).toBe(false);
  });
  it('rejects unknown versions, malformed shapes, roles, instructions and oversized text',()=>{
    const raw=JSON.parse(exportTactic(tactic()));
    expect(readTactic(JSON.stringify({...raw,version:999}))).toBeUndefined();
    expect(readTactic(JSON.stringify({...raw,plan:{...raw.plan,formation:'custom:broken'}}))).toBeUndefined();
    expect(readTactic(JSON.stringify({...raw,plan:{...raw.plan,roles:[{role:'gk',duty:'D'}]}}))).toBeUndefined();
    expect(readTactic(JSON.stringify({...raw,plan:{...raw.plan,instr:{tempo:'illegal'}}}))).toBeUndefined();
    expect(readTactic(' '.repeat(SHARE_LIMIT+1))).toBeUndefined();
  });
  it('maps saved set-piece geometry and assignments to receiving club slots without exporting IDs',()=>{
    const source=context('source'),dest=context('destination'),r:Routines={...DEFAULT_ROUTINES,corner:'near' as const,cornerTarget:'sourceplayer3',throwTaker:'sourceplayer2',specialists:{near:'sourceplayer4'},takerPriorities:{corner:['sourceplayer2','not-in-xi']},layouts:{corner:[{id:'sourceplayer3',x:25,y:20},{id:'sourceplayer5',x:75,y:20}]}};
    enableRestartVariant(r,'fk','right');
    r.restartVariants!.right!.fk!.settings.fkTaker='sourceplayer6';
    const text=exportSetPieces(source,{name:'Aerial',settings:r});
    expect(text.includes('sourceplayer')).toBe(false);expect(text.includes('not-in-xi')).toBe(false);
    const plan=readSetPieces(text)!;const p=resolveSharedSetPieces(dest,plan);
    expect(p.cornerTarget).toBe('destinationplayer3');expect(p.specialists?.near).toBe('destinationplayer4');
    expect(p.layouts?.corner?.[0]).toEqual({id:'destinationplayer3',x:25,y:20});expect(p.takerPriorities?.corner).toEqual(['destinationplayer2']);
    expect(p.restartVariants?.right?.fk?.settings.fkTaker).toBe('destinationplayer6');
    expect(importSetPieces(dest,text)).toBe(true);expect(importSetPieces(dest,text)).toBe(true);
    expect(setPiecePlans(dest).map(p=>p.name)).toEqual(['Aerial','Aerial (2)']);expect(dest.routines).toBeUndefined();
  });
  it('rejects bad marker geometry, raw player IDs and wrong document type, leaving the library unchanged',()=>{
    const dest=context('destination'),source=context('source'),text=exportSetPieces(source,{name:'Plan',settings:DEFAULT_ROUTINES}),raw=JSON.parse(text);
    expect(importSetPieces(dest,JSON.stringify({...raw,settings:{...raw.settings,cornerTarget:'arbitrary-player-id'}}))).toBe(false);
    expect(importSetPieces(dest,JSON.stringify({...raw,settings:{...raw.settings,layouts:{corner:[{id:'slot:1',x:10,y:10},{id:'slot:2',x:10,y:10}]}}}))).toBe(false);
    expect(importSetPieces(dest,exportTactic(tactic()))).toBe(false);
    expect(setPiecePlans(dest)).toHaveLength(0);
  });
  it('remaps slots between different formations and refuses a full library atomically',()=>{
    const source=context('source'),dest=context('destination');dest.formation='4-2-3-1';
    const text=exportSetPieces(source,{name:'Plan',settings:{...DEFAULT_ROUTINES,cornerTarget:'sourceplayer3'}});
    expect(resolveSharedSetPieces(dest,readSetPieces(text)!).cornerTarget).toBe('destinationplayer'+shapeMap(source.formation,dest.formation)[3]);
    for(let i=0;i<SET_PIECE_PLAN_LIMIT;i++)expect(importSetPieces(dest,text)).toBe(true);
    const saved=JSON.stringify(dest.setPieceLibrary);expect(importSetPieces(dest,text)).toBe(false);expect(JSON.stringify(dest.setPieceLibrary)).toBe(saved);
  });
  it('skips unavailable receiving line-up slots instead of retaining foreign IDs',()=>{
    const source=context('source'),dest=context('destination');
    const text=exportSetPieces(source,{name:'Plan',settings:{...DEFAULT_ROUTINES,cornerTarget:'sourceplayer3',layouts:{corner:[{id:'sourceplayer3',x:20,y:20}]}}});
    delete dest.players.destinationplayer3;
    const p=resolveSharedSetPieces(dest,readSetPieces(text)!);
    expect(p.cornerTarget).toBeUndefined();expect(p.layouts?.corner).toBeUndefined();
  });
});

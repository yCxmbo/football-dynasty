import { describe, expect, it } from 'vitest';
import { oppositionMatchups } from './opposition-matchups';
import { BUILTIN_FORMATIONS, createCustomFormation, layoutOf, slotsOf, shapeMap } from './match';

const xi=Array.from({length:11},(_,i)=>({id:'u'+i,name:'Our '+i,attributes:{Dribbling:15,Marking:10,Acceleration:15,'Off the Ball':15,Technique:15,Tackling:10,Positioning:10,Pace:10}}));
const theirs=xi.map((p,i)=>({...p,id:'t'+i,name:'Their '+i}));
const high={lineup:85,attributes:85};
describe('opposition tactical matchups',()=>{
  it('mirrors both axes, including the opposition left flank into our right',()=>{
    const a=oppositionMatchups({formation:'4-3-3'},'attack',xi,'4-3-3',theirs,high);
    expect(a.theirs[1].x).toBe(86);expect(a.theirs[1].y).toBe(30);
    expect(a.lanes.find(l=>l.lane==='right')?.defenders.some(p=>p.player.id==='t1')).toBe(true);
    expect(a.lanes.find(l=>l.lane==='left')?.defenders.some(p=>p.player.id==='t1')).toBe(false);
  });
  it('maps our saved attacking or defending phase without losing player identities',()=>{
    const s={formation:'4-2-3-1',attFormation:'4-2-4',defFormation:'3-4-3'} as const;
    for(const phase of ['attack','defence'] as const){
      const a=oppositionMatchups(s,phase,xi,'4-3-3',theirs,high);
      const map=shapeMap(s.formation,a.formation);
      for(let i=0;i<xi.length;i++)expect(a.ours.find(p=>p.slot===map[i])?.player.id).toBe(xi[i].id);
    }
  });
  it('recommends exploiting a central offensive overload and protecting a central defensive deficit',()=>{
    const a=oppositionMatchups({formation:'4-2-4'},'attack',xi,'3-4-3',theirs,high);
    expect(a.lanes[1].edge).toBe(1);expect(a.suggestion?.change).toEqual({approach:'middle'});
    const b=oppositionMatchups({formation:'3-4-3'},'defence',xi,'4-2-4',theirs,high);
    expect(b.lanes[1].edge).toBe(1);expect(b.suggestion?.change).toEqual({defWidth:'narrow'});
  });
  it('withholds recommendations for incomplete lineups or limited scouting evidence',()=>{
    for(const a of [oppositionMatchups({formation:'4-2-4'},'attack',xi,'3-4-3',theirs.slice(0,10),high),oppositionMatchups({formation:'4-2-4'},'attack',xi,'3-4-3',theirs,{lineup:49,attributes:90})]){
      expect(a.reliable).toBe(false);expect(a.duels.length).toBe(0);expect(a.suggestion).toBeUndefined();
    }
  });
  it('withholds individual opponent attribute estimates until high confidence',()=>{
    const a=oppositionMatchups({formation:'4-2-4'},'attack',xi,'3-4-3',theirs,{lineup:80,attributes:74});
    const b=oppositionMatchups({formation:'4-2-4'},'attack',xi,'3-4-3',theirs,high);
    expect(a.duels.length).toBeGreaterThan(0);
    expect(a.duels.every(d=>d.ourRating===undefined&&d.theirRating===undefined)).toBe(true);
    expect(b.duels[0].ourRating).toBe(15);expect(b.duels[0].theirRating).toBe(10);
    expect(b.duels.every(d=>d.distance<=34)).toBe(true);
  });
  it('supports all built-in and serialized asymmetric custom shapes without inventing players',()=>{
    const layout=layoutOf('4-3-3').map(([x,y],i):[number,number]=>[i===1?x+3:x,y]);
    const custom=createCustomFormation('Asymmetric',slotsOf('4-3-3'),layout)!;
    expect(custom).toBeTruthy();
    for(const formation of [...BUILTIN_FORMATIONS,custom]){
      const a=oppositionMatchups({formation},'attack',xi,custom,theirs,high);
      expect(a.ours.length).toBe(11);expect(a.theirs.length).toBe(11);
      expect(a.lanes.reduce((n,l)=>n+l.attackers.length,0)).toBeLessThanOrEqual(10);
      expect(a.lanes.reduce((n,l)=>n+l.defenders.length,0)).toBeLessThanOrEqual(10);
    }
  });
});

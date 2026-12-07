import { describe, expect, it } from 'vitest';
import { DEFAULT_ROUTINES, eligiblePriorities, orderedTakers } from './routines';
import { newGame, squadOf } from './game';
import { createLive, defaultOrder, setPieceTaker } from './live';
import { pickLineup } from './match';
describe('set-piece taker priorities',()=>{
  it('filters unavailable and duplicate players without changing order',()=>{
    expect(eligiblePriorities(['b','a','b','missing','c'],['a','b'])).toEqual(['b','a']);
  });
  it('uses side-specific choices before general priorities and legacy primary',()=>{
    const r={...DEFAULT_ROUTINES,takerPriorities:{corner:['a','b'],cornerLeft:['c','b'],cornerRight:['d']}};
    expect(orderedTakers(r,'corner',['a','b','c','d','e'],'e','left')).toEqual(['c','b','a','e']);
    expect(orderedTakers(r,'corner',['a','b','c','e'],'e','right')).toEqual(['a','b','e']);
    expect(orderedTakers(undefined,'corner',['a'],'a')).toEqual(['a']);
    expect(orderedTakers(undefined,'pen',['a'],'b')).toEqual([]);
  });
  it('uses configured on-pitch priorities in matches and shootouts',()=>{
    const s=newGame({seed:91,userClubId:'ash',managerName:'T',currency:'EUR'});
    const squad=squadOf(s,'ash');
    const xi=pickLineup(squad,'4-3-3').map(id=>s.players[id]);
    const a=xi[3].id,b=xi[4].id;
    const opponentId=Object.keys(s.clubs).find(id=>id!=='ash'&&squadOf(s,id).filter(p=>p.squad==='First team').length>=11)!;
    const away=pickLineup(squadOf(s,opponentId),'4-3-3').map(id=>s.players[id]);
    const lm=createLive(17,{xi,bench:[],formation:'4-3-3',name:'Home',user:true,routines:{...DEFAULT_ROUTINES,takerPriorities:{pen:['missing',b,a],fk:[a,b]}}},{xi:away,bench:[],formation:'4-3-3',name:'Away'},'Test');
    expect(setPieceTaker(lm,lm.home,'pen')?.id).toBe(b);
    expect(defaultOrder(lm,'home').slice(0,2)).toEqual([b,a]);
    lm.home.xi[4]=null;
    expect(setPieceTaker(lm,lm.home,'pen')?.id).toBe(a);
    expect(defaultOrder(lm,'home')).not.toContain(b);
  });
});

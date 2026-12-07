import { describe, expect, it } from 'vitest';
import { newGame, squadOf } from './game';
import { sharedMinutes, learnPartnerships, partnershipMap, unitCohesion } from './partnerships';
import type { PlayerRating } from './types';
const rating = (id:string,minutes:number,subbedOn?:number):PlayerRating => ({playerId:id,rating:7,goals:0,assists:0,minutes,subbedOn});
describe('tactical partnerships',()=>{
  it('counts actual overlapping playing time rather than total appearances',()=>{
    expect(sharedMinutes(rating('a',60),rating('b',30,60))).toBe(0);
    expect(sharedMinutes(rating('a',90),rating('b',30,60))).toBe(30);
    expect(sharedMinutes(rating('a',60),rating('b',45,45))).toBe(15);
  });
  it('learns symmetric relationships, caps experience and resets on transfer',()=>{
    const s=newGame({seed:91,userClubId:'ash',managerName:'T',currency:'EUR'});
    const [a,b]=squadOf(s,'ash');
    for(let i=0;i<15;i++) learnPartnerships(s.players,[rating(a.id,90),rating(b.id,90)],'ash');
    expect(partnershipMap(a)?.[b.id]).toBe(900);
    expect(partnershipMap(b)?.[a.id]).toBe(900);
    a.clubId='other';
    expect(partnershipMap(a)).toBeUndefined();
  });
  it('calculates chemistry separately per unit and includes new players at zero',()=>{
    const xi=['g','a','b','c','d','e','f','h','i','j','k'];
    const maps={i:{j:900,k:900},j:{i:900,k:900},k:{i:900,j:900}};
    expect(unitCohesion('4-3-3',xi,maps)).toEqual({defence:0,midfield:0,attack:1});
    expect(unitCohesion('4-3-3',[...xi.slice(0,10),'new'],maps).attack).toBeCloseTo(1/3);
  });
});

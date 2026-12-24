import {describe,it,expect} from 'vitest';
import {newGame,migrate} from './game';
import {hire,maxRatingFor} from './staff';
import {recruitmentPosition,squadNeeds,recruitmentRanking} from './recruitment-analysis';
import {contractSeasonYear} from './contract-years';
import {seenRange} from './transfers';

function game(){
  const s=newGame({seed:47,userClubId:'ash',managerName:'T',currency:'EUR'});
  s.clubs.ash.balance=1e9;s.clubs.ash.transferBudget=1e9;s.clubs.ash.wageBudget=1e9;
  return s;
}
describe('recruitment analysis',()=>{
  it('counts formation slots and each natural-position player once, distinguishing expiring contracts',()=>{
    const s=game();s.formation='4-3-3';
    const p=Object.values(s.players).find(p=>p.clubId==='ash'&&p.pos==='GK'&&p.squad==='First team')!;
    delete p.loan;delete p.preContract;delete p.retirementPlan;
    const year=contractSeasonYear(s,'ash');p.contractEnd=year+2;
    const needs=squadNeeds(s),gk=needs.find(n=>n.position==='GK')!;
    expect(needs.reduce((sum,n)=>sum+n.starters,0)).toBe(11);
    expect(gk.target).toBe(2);
    expect(gk.depth).toBe(Object.values(s.players).filter(p=>p.clubId==='ash'&&p.pos==='GK'&&p.squad==='First team'&&!p.id.startsWith('nt-')).length);
    p.contractEnd=year;const after=squadNeeds(s).find(n=>n.position==='GK')!;
    expect(after.depth).toBe(gk.depth);expect(after.secure).toBe(gk.secure-1);expect(after.departures).toBe(gk.departures+1);
    expect(recruitmentPosition('LWB')).toBe('LB');expect(recruitmentPosition('RM')).toBe('RW');
  });
  it('requires an analyst and sufficient scouting, deduplicates targets and uses real recorded samples',()=>{
    const s=game(),[p,q]=Object.values(s.players).filter(p=>p.clubId!=='ash'&&s.clubs[p.clubId]?.league&&!p.loan&&!p.preContract&&!p.id.startsWith('nt-'));
    s.knowledge[p.id]=60;s.knowledge[q.id]=59;
    expect(recruitmentRanking(s,[p])).toEqual([]);
    const analyst=s.staffPool!.find(m=>m.role==='recruitmentAnalyst'&&m.rating<=maxRatingFor(s.clubs.ash.reputation))!;
    expect(hire(s,analyst.id)).toBeNull();
    p.current.apps=4;p.current.ratingSum=28;
    const before=JSON.stringify({clubs:s.clubs,knowledge:s.knowledge,negotiations:s.negotiations,rng:s.rngState});
    const rows=recruitmentRanking(s,[p,p,q]);expect(rows).toHaveLength(1);
    expect(rows[0].playerId).toBe(p.id);expect(rows[0].abilityRange).toEqual(seenRange(p.ability,60));
    expect(rows[0].averageRating).toBeUndefined();expect(rows[0].affordable).toBe(true);
    expect(JSON.stringify({clubs:s.clubs,knowledge:s.knowledge,negotiations:s.negotiations,rng:s.rngState})).toBe(before);
    p.current.apps=5;p.current.ratingSum=35;expect(recruitmentRanking(s,[p])[0].averageRating).toBe(7);
    s.clubs.ash.wageBudget=0;expect(recruitmentRanking(s,[p])[0].affordable).toBe(false);
  });
  it('preserves v3 candidates and adds the recruitment analyst market once',()=>{
    const s=game();s.staffPool=s.staffPool!.filter(m=>m.role!=='recruitmentAnalyst');
    s.specialistMarket=s.specialistMarket!.replace(/:v4$/,':v3');
    const ids=s.staffPool.map(m=>m.id);migrate(s);
    expect(s.staffPool!.filter(m=>m.role!=='recruitmentAnalyst').map(m=>m.id)).toEqual(ids);
    expect(s.staffPool!.filter(m=>m.role==='recruitmentAnalyst')).toHaveLength(3);
    migrate(s);expect(s.staffPool!.filter(m=>m.role==='recruitmentAnalyst')).toHaveLength(3);
  });
});

import {describe,it,expect} from 'vitest';
import {newGame} from './game';
import {allocatePlanningSlots,projectSquad,projectionNeeds} from './recruitment-planning';
import {contractSeasonYear} from './contract-years';
import type {Player} from './types';

function game(){return newGame({seed:47,userClubId:'ash',managerName:'T',currency:'EUR'});}
describe('recruitment planning',()=>{
  it('reassigns versatile players to fill starters without counting them twice',()=>{
    const s=game(),p=Object.values(s.players).find(p=>p.clubId==='ash')!;
    const versatile:Player={...p,id:'versatile',pos:'CB',positions:{CB:'natural',RB:'accomplished'},ability:150};
    const centre:Player={...p,id:'centre',pos:'CB',positions:{CB:'natural'},ability:100};
    const reserve:Player={...p,id:'reserve',pos:'CB',positions:{CB:'natural',RB:'competent'},ability:80};
    const slots=allocatePlanningSlots(['CB','RB'],[versatile,centre,reserve]);
    expect(slots.filter(x=>x.starter&&x.playerId)).toHaveLength(2);
    expect(slots.find(x=>x.starter&&x.position==='RB')?.playerId).toBe('versatile');
    const assigned=slots.flatMap(s=>s.playerId?[s.playerId]:[]);
    expect(assigned).toHaveLength(3);expect(new Set(assigned).size).toBe(assigned.length);
    expect(slots.find(x=>!x.starter&&x.position==='RB')?.playerId).toBeUndefined();
    expect(slots.find(x=>x.playerId==='versatile')?.secondary).toBe(true);
  });
  it('projects actual contract seasons rather than assuming renewals, and does not mutate saves',()=>{
    const s=game(),p=Object.values(s.players).find(p=>p.clubId==='ash'&&p.squad==='First team')!;
    delete p.loan;delete p.preContract;delete p.retirementPlan;
    const year=contractSeasonYear(s,'ash');p.contractEnd=year+1;
    const before=JSON.stringify(s);
    const now=projectSquad(s,0),next=projectSquad(s,1),later=projectSquad(s,2);
    expect(now.year).toBe(year);expect(next.year).toBe(year+1);expect(later.year).toBe(year+2);
    expect(now.departures).toEqual([]);
    expect(next.departures.some(d=>d.playerId===p.id)).toBe(false);
    expect(later.departures.find(d=>d.playerId===p.id)?.reason).toBe('contract');
    expect(later.slots.some(slot=>slot.playerId===p.id)).toBe(false);
    for(const projection of [now,next,later]){
      expect(projection.slots.filter(s=>s.starter)).toHaveLength(11);
      const ids=projection.slots.flatMap(slot=>slot.playerId?[slot.playerId]:[]);
      expect(new Set(ids).size).toBe(ids.length);
      expect(projectionNeeds(projection).reduce((n,p)=>n+p.target,0)).toBe(22);
    }
    expect(JSON.stringify(s)).toBe(before);
  });
  it('excludes pre-contract departures and announced retirement from future squad coverage',()=>{
    const s=game(),[p,q]=Object.values(s.players).filter(p=>p.clubId==='ash'&&p.squad==='First team');
    delete p.loan;delete q.loan;delete q.preContract;
    p.preContract='another-club';q.retirementPlan={clubId:'ash',country:s.clubs.ash.country,season:contractSeasonYear(s,'ash'),announcedOn:'2026-07-01'};
    expect(projectSquad(s,1).departures.find(d=>d.playerId===p.id)?.reason).toBe('pre-contract');
    expect(projectSquad(s,1).departures.find(d=>d.playerId===q.id)?.reason).toBe('retirement');
  });
});

import {describe,it,expect} from 'vitest';
import {newGame} from './game';
import {hireRecruitmentScout,dismissRecruitmentScout,staffWageBill,scoutSkill,type StaffMember} from './staff';
import {addAssignment,endAssignment,maxAssignments,chiefAssignmentCapacity,scoutingNetworkDay} from './network';
import {dateOf} from './windows';

const game=()=>newGame({seed:41,userClubId:'ash',managerName:'Test',currency:'EUR'});
const candidate:StaffMember={id:'test-scout',name:'Test Scout',nationality:'ENG',age:42,role:'scout',rating:10,wage:500};
describe('recruitment department',()=>{
  it('hires a separate scout, includes wages and protects active assignments',()=>{
    const s=game();s.clubs.ash.balance=1e8;s.staffPool=[candidate];const chief=s.staff!.scout!.id,bill=staffWageBill(s),capacity=maxAssignments(s);
    expect(hireRecruitmentScout(s,candidate.id)).toBeNull();
    expect(s.staff?.scout?.id).toBe(chief);
    expect(staffWageBill(s)).toBe(bill+candidate.wage);
    expect(maxAssignments(s)).toBe(capacity+1);
    expect(addAssignment(s,{kind:'brief',scoutId:candidate.id,brief:{}},4)).toBeNull();
    expect(addAssignment(s,{kind:'brief',scoutId:candidate.id,brief:{}},4)).not.toBeNull();
    expect(dismissRecruitmentScout(s,candidate.id)).not.toBeNull();
    endAssignment(s,s.network!.assignments[0].id);
    const balance=s.clubs.ash.balance;
    expect(dismissRecruitmentScout(s,candidate.id)).toBeNull();
    expect(s.clubs.ash.balance).toBe(balance-8*candidate.wage);
    expect(staffWageBill(s)).toBe(bill);
  });
  it('keeps chief and regional scout capacity separate',()=>{
    const s=game();s.clubs.ash.balance=1e8;s.staffPool=[candidate];hireRecruitmentScout(s,candidate.id);
    for(let i=0;i<chiefAssignmentCapacity(s);i++)expect(addAssignment(s,{kind:'brief',brief:{}},4)).toBeNull();
    expect(addAssignment(s,{kind:'brief',brief:{}},4)).not.toBeNull();
    expect(addAssignment(s,{kind:'brief',scoutId:candidate.id,brief:{}},4)).toBeNull();
  });
  it('combines league, age and position restrictions and attributes discoveries to a scout',()=>{
    const s=game();s.clubs.ash.balance=1e8;s.staffPool=[candidate];hireRecruitmentScout(s,candidate.id);
    const league=s.clubs.ash.league!;
    expect(addAssignment(s,{kind:'league',target:league,scoutId:candidate.id,brief:{pos:'CB',minAge:18,maxAge:35}},4)).toBeNull();
    const start=Date.parse(dateOf(s));
    for(let i=1;i<=4;i++){s.today=new Date(start+i*7*86400000).toISOString().slice(0,10);scoutingNetworkDay(s);}
    expect(s.network!.recs.length).toBeGreaterThan(0);
    for(const r of s.network!.recs){const p=s.players[r.playerId];expect(s.clubs[p.clubId].league).toBe(league);expect(p.pos).toBe('CB');expect(p.age).toBeGreaterThanOrEqual(18);expect(p.age).toBeLessThanOrEqual(35);expect(r.scoutName).toBe(candidate.name);expect(s.knowledge[p.id]).toBeGreaterThanOrEqual(55);}
  });
  it('uses consistent bounded scout specialties and rejects invalid search criteria',()=>{
    const s=game();
    for(const skill of ['current','potential','observation'] as const){expect(scoutSkill(candidate,skill)).toBe(scoutSkill({...candidate},skill));expect(scoutSkill({...candidate,rating:20},skill)).toBeLessThanOrEqual(20);}
    expect(addAssignment(s,{kind:'brief',brief:{minAge:30,maxAge:20}},4)).not.toBeNull();
    expect(addAssignment(s,{kind:'league',target:'not-a-league'},4)).not.toBeNull();
  });
});

import {describe,it,expect} from 'vitest';
import {newGame,advanceDay} from './game';
import {dateOf} from './windows';
import {employedStaff,hire,hireRecruitmentScout,staffAskingWage,staffWageBill,progressStaffContracts,renewStaff,ensureStaffContracts,terminationPayment} from './staff';
import {addAssignment,chiefAssignmentCapacity} from './network';

const game=()=>newGame({seed:5,userClubId:'ash',managerName:'Test',currency:'EUR'});
describe('staff contract lifecycle',()=>{
  it('initializes dated contracts and migrates incumbents without changing wages or RNG',()=>{
    const s=game(),m=s.staff!.coach!,bill=staffWageBill(s),rng=s.rngState;
    expect(employedStaff(s).every(x=>x.contract!.expires>dateOf(s))).toBe(true);
    delete m.contract;ensureStaffContracts(s);
    expect(m.contract!.signed).toBe(dateOf(s));
    expect(staffWageBill(s)).toBe(bill);expect(s.rngState).toBe(rng);
  });
  it('rejects underbidding and invalid terms, and stores a negotiated hiring wage',()=>{
    const s=game();s.clubs.ash.balance=1e8;const m=s.staffPool!.find(x=>x.rating<=10)!;
    const old=s.staff![m.role]!.id,bal=s.clubs.ash.balance;
    expect(hire(s,m.id,{years:2,wage:m.wage-1})).not.toBeNull();
    expect(hire(s,m.id,{years:0,wage:m.wage})).not.toBeNull();
    expect(s.staff![m.role]!.id).toBe(old);expect(s.clubs.ash.balance).toBe(bal);
    expect(hire(s,m.id,{years:3,wage:m.wage+100})).toBeNull();
    expect(s.staff![m.role]!.wage).toBe(m.wage+100);
    expect(s.staff![m.role]!.contract!.signed).toBe(dateOf(s));
    expect(Number(s.staff![m.role]!.contract!.expires.slice(0,4))).toBe(Number(dateOf(s).slice(0,4))+3);
  });
  it('warns once, renews a contract and resets the notice',()=>{
    const s=game();s.clubs.ash.balance=1e8;const m=s.staff!.coach!;
    m.contract={signed:'2025-07-01',expires:'2026-08-01'};
    const events=progressStaffContracts(s,'2026-07-01');
    expect(events.filter(x=>x.member.id===m.id&&!x.expired)).toHaveLength(1);
    expect(progressStaffContracts(s,'2026-07-01')).toHaveLength(0);
    expect(renewStaff(s,m.id,{years:2,wage:staffAskingWage(m)})).toBeNull();
    expect(m.contract!.expires>'2026-08-01').toBe(true);expect(m.contract!.warned).toBeUndefined();
  });
  it('expires staff without compensation, frees wages, ends their assignments and keeps reports',()=>{
    const s=game();s.clubs.ash.balance=1e8;
    s.staffPool=[{id:'test-scout',name:'Scout',age:40,nationality:'ENG',role:'scout',rating:8,wage:500}];
    expect(hireRecruitmentScout(s,'test-scout')).toBeNull();
    const m=s.recruitmentScouts![0],chief=s.staff!.scout!;
    expect(addAssignment(s,{kind:'brief',brief:{},scoutId:m.id},4)).toBeNull();
    expect(addAssignment(s,{kind:'brief',brief:{}},4)).toBeNull();
    const date=dateOf(s),bill=staffWageBill(s),balance=s.clubs.ash.balance;
    m.contract!.expires=date;chief.contract!.expires=date;
    expect(terminationPayment(s,m)).toBe(0);
    expect(progressStaffContracts(s,date).filter(x=>x.expired)).toHaveLength(2);
    expect(s.staff!.scout).toBeUndefined();expect(chiefAssignmentCapacity(s)).toBe(0);
    expect(s.network!.assignments).toHaveLength(0);
    expect(staffWageBill(s)).toBe(bill-m.wage-chief.wage);
    expect(s.clubs.ash.balance).toBe(balance);expect(s.staffPool!.some(x=>x.id===m.id&&!x.contract)).toBe(true);
    expect(progressStaffContracts(s,date)).toHaveLength(0);
  });
  it('processes expiry on daily career progression',()=>{
    const s=game(),m=s.staff!.coach!;
    m.contract!.expires=dateOf(s);
    advanceDay(s);
    expect(s.staff!.coach).toBeUndefined();
    expect(s.inbox.some(x=>x.subject==='Staff contract expired'&&x.from===m.name)).toBe(true);
  });
});

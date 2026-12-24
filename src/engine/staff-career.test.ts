import {describe,it,expect} from 'vitest';
import {newGame,migrate,advanceDay} from './game';
import {dateOf} from './windows';
import {staffWageBill,staffAskingWage,staffWage,renewStaff} from './staff';
import {staffPersonality,staffProfessionalReputation,staffCareerOf,staffCareerTrust,suggestedCareerGoal,promiseStaffCareerGoal,progressStaffCareers,staffRenewalPremium} from './staff-career';
const game=()=>newGame({seed:47,userClubId:'ash',managerName:'T',currency:'EUR'});
const after=(d:string,days:number)=>new Date(Date.parse(d)+days*86400000).toISOString().slice(0,10);
describe('staff career commitments',()=>{
 it('derives stable personality and reputation without changing RNG or payroll; fulfills a real qualification goal once',()=>{
  const s=game(),m=s.staff!.coach!,rng=s.rngState;
  m.rating=10;m.qualification=1;m.wage=staffWage(m.rating);
  // Pick a deterministic identity whose preferred goal is development.
  for(let i=0;staffPersonality(m)!=='development';i++)m.id='career-development-'+i;
  const bill=staffWageBill(s),rep=staffProfessionalReputation(m);
  expect(suggestedCareerGoal(s,m)).toEqual({kind:'qualification',target:2});
  expect(promiseStaffCareerGoal(s,m.id)).toBeNull();expect(promiseStaffCareerGoal(s,m.id)).not.toBeNull();
  const commitment=staffCareerOf(s,m)!.active!;
  expect(progressStaffCareers(s,dateOf(s))).toEqual([]);
  m.qualification=2;m.rating=11;
  expect(progressStaffCareers(s,commitment.due)[0].outcome.status).toBe('fulfilled');
  expect(staffCareerTrust(s,m)).toBe(70);expect(staffProfessionalReputation(m)).toBeGreaterThan(rep);
  expect(progressStaffCareers(s,commitment.due)).toEqual([]);expect(staffWageBill(s)).toBe(bill);expect(s.rngState).toBe(rng);
  migrate(s);expect(staffCareerOf(s,m)?.history).toHaveLength(1);
 });
 it('marks a missed goal once, increases future asking wages within the cap and never charges current payroll',()=>{
  const s=game(),m=s.staff!.coach!;m.rating=10;m.qualification=3;m.wage=staffWage(m.rating);
  const asking=staffAskingWage(m),bill=staffWageBill(s);
  expect(promiseStaffCareerGoal(s,m.id)).toBeNull();const due=m.career!.active!.due;
  expect(progressStaffCareers(s,due)[0].outcome.status).toBe('missed');
  expect(staffCareerTrust(s,m)).toBe(45);expect(staffRenewalPremium(m)).toBeGreaterThan(0);expect(staffRenewalPremium(m)).toBeLessThanOrEqual(.05);
  expect(staffAskingWage(m)).toBeGreaterThan(asking);expect(staffWageBill(s)).toBe(bill);
  expect(progressStaffCareers(s,after(due,1))).toEqual([]);
 });
 it('resolves actual contract renewal during daily progression with a notification',()=>{
  const s=game(),m=s.staff!.coach!;s.clubs.ash.balance=1e8;
  m.rating=10;m.qualification=3;m.contract!.expires=after(dateOf(s),120);
  for(let i=0;staffPersonality(m)!=='security';i++)m.id='career-security-'+i;
  expect(promiseStaffCareerGoal(s,m.id)).toBeNull();expect(m.career!.active!.goal.kind).toBe('security');
  expect(renewStaff(s,m.id,{years:2,wage:staffAskingWage(m)})).toBeNull();
  for(let i=0;i<3;i++)advanceDay(s);
  expect(m.career!.history[0].status).toBe('fulfilled');expect(s.inbox.some(x=>x.subject==='Staff career promise fulfilled')).toBe(true);
 });
});

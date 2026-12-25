import {describe,it,expect} from 'vitest';
import {newGame,migrate} from './game';
import {dateOf} from './windows';
import {staffWageBill,staffAskingWage,staffOfferExpiry} from './staff';
import {staffPersonality} from './staff-career';
import {startStaffTalk,staffTalkDesk,staffTalkQuote,submitStaffTalkOffer,signStaffTalk,progressStaffTalks,staffTalkBlock} from './staff-negotiations';
import {addSecondManager,swapTo} from './humans';
const game=()=>newGame({seed:47,userClubId:'ash',managerName:'T',currency:'EUR'});
const shift=(s:ReturnType<typeof game>,n:number)=>{s.today=new Date(Date.parse(dateOf(s))+n*86400000).toISOString().slice(0,10);};
describe('staff negotiations',()=>{
 it('counters, agrees and signs only after explicit confirmation and budget revalidation',()=>{
  const s=game();s.clubs.ash.balance=1e8;const bill=staffWageBill(s),cash=s.clubs.ash.balance,rng=s.rngState;
  s.staffPool=[{id:'candidate',name:'Coach',role:'coach',rating:5,wage:500,nationality:'ENG',age:40}];
  const old=s.staff!.coach!.id;
  expect(startStaffTalk(s,'candidate','hire')).toBeNull();expect(submitStaffTalkOffer(s,{years:2,wage:400})).toBeNull();
  const t=staffTalkDesk(s)!.active!,counter=t.rounds[0].counter!;
  expect(t.rounds[0].status).toBe('counter');expect(submitStaffTalkOffer(s,counter)).toBeNull();expect(t.agreed).toEqual(counter);
  expect(s.staff!.coach!.id).toBe(old);expect(staffWageBill(s)).toBe(bill);expect(s.clubs.ash.balance).toBe(cash);expect(s.rngState).toBe(rng);
  s.clubs.ash.balance=0;expect(signStaffTalk(s)).not.toBeNull();expect(s.staff!.coach!.id).toBe(old);
  s.clubs.ash.balance=cash;expect(signStaffTalk(s)).toBeNull();expect(s.staff!.coach!.id).toBe('candidate');
  expect(staffTalkDesk(s)?.history[0].status).toBe('signed');expect(signStaffTalk(s)).not.toBeNull();
 });
 it('limits patience, blocks immediate reopening, and archives expired unsigned offers',()=>{
  const s=game(),m=s.staff!.coach!;m.contract!.expires=new Date(Date.parse(dateOf(s))+30*86400000).toISOString().slice(0,10);
  expect(startStaffTalk(s,m.id,'renew')).toBeNull();
  for(let i=0;i<3;i++)expect(submitStaffTalkOffer(s,{years:2,wage:Math.floor(staffAskingWage(m)*.8)})).toBeNull();
  expect(staffTalkDesk(s)?.history[0].status).toBe('walked');expect(startStaffTalk(s,m.id,'renew')).toMatch(/14 days/);
  shift(s,14);expect(startStaffTalk(s,m.id,'renew')).toBeNull();const t=staffTalkDesk(s)!.active!;
  expect(submitStaffTalkOffer(s,staffTalkQuote(s,t,2)!)).toBeNull();const old=m.contract!.expires;
  shift(s,8);expect(progressStaffTalks(s)?.status).toBe('expired');expect(progressStaffTalks(s)).toBeUndefined();expect(m.contract!.expires).toBe(old);
 });
 it('reflects personality, preserves talks through migration and isolates hot-seat managers',()=>{
  const s=game(),m=s.staff!.coach!;
  m.contract!.expires=new Date(Date.parse(dateOf(s))+30*86400000).toISOString().slice(0,10);
  for(let i=0;staffPersonality(m)!=='security';i++)m.id='security-'+i;
  expect(startStaffTalk(s,m.id,'renew')).toBeNull();const t=staffTalkDesk(s)!.active!;
  expect(staffTalkQuote(s,t,1)!.wage).toBeGreaterThan(staffTalkQuote(s,t,3)!.wage);
  migrate(s);expect(staffTalkDesk(s)?.active?.memberId).toBe(m.id);
  const club=Object.keys(s.clubs).find(id=>id!==s.userClubId)!;addSecondManager(s,club,'Other',{});swapTo(s,1);expect(staffTalkDesk(s)).toBeUndefined();
  swapTo(s,0);expect(staffTalkDesk(s)?.active?.memberId).toBe(m.id);
  s.staff!.coach!.contract!.expires=staffOfferExpiry(s,3);expect(staffTalkBlock(s,t)).toBeTruthy();
 });
 it('signs an additional scout without replacing the chief scout and rejects stale appointments',()=>{
  const s=game();s.clubs.ash.balance=1e8;const chief=s.staff!.scout!.id;
  s.staffPool=[{id:'scout',name:'Scout',role:'scout',rating:5,wage:500,nationality:'ENG',age:40},{id:'coach',name:'Coach',role:'coach',rating:5,wage:500,nationality:'ENG',age:40}];
  expect(startStaffTalk(s,'scout','scout')).toBeNull();expect(submitStaffTalkOffer(s,staffTalkQuote(s,staffTalkDesk(s)!.active!,2)!)).toBeNull();
  expect(signStaffTalk(s)).toBeNull();expect(s.staff!.scout!.id).toBe(chief);expect(s.recruitmentScouts?.some(m=>m.id==='scout')).toBe(true);
  expect(startStaffTalk(s,'coach','hire')).toBeNull();expect(submitStaffTalkOffer(s,staffTalkQuote(s,staffTalkDesk(s)!.active!,2)!)).toBeNull();
  delete s.staff!.coach;expect(signStaffTalk(s)).toMatch(/staffing situation/);
 });
});

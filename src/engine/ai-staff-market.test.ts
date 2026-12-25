import {describe,it,expect} from 'vitest';
import {newGame,advanceDay,migrate,today} from './game';
import {enableAIStaffMarket,progressAIStaffMarket,aiStaffBudget,aiStaffPayroll,aiStaffOperatingCost,aiStaffDevelopmentFactor} from './ai-staff-market';
import {staffPerWeek,dailyOperatingFinance} from './finance';
import {dailyOperatingShare} from './daily-operating-finance';
import {staffWageBill,staffWage} from './staff';
import {isHuman} from './humans';
import {withSquadIndex} from './index';
const game=(experimentalIndependentRollover=true)=>newGame({seed:47,userClubId:'ash',managerName:'T',currency:'EUR',experimentalIndependentRollover});
const shift=(s:ReturnType<typeof game>,n:number)=>{s.today=new Date(Date.parse(today(s))+n*86400000).toISOString().slice(0,10);};
describe('AI staff market',()=>{
 it('is opt-in, deterministic and preserves human payroll, cash and RNG',()=>{
  const legacy=game(false);expect(enableAIStaffMarket(legacy)).not.toBeNull();expect(legacy.aiStaffMarket).toBeUndefined();
  const s=game(),copy=structuredClone(s),bill=staffWageBill(s),rng=s.rngState,balances=Object.values(s.clubs).map(c=>c.balance);
  expect(enableAIStaffMarket(s)).toBeNull();expect(enableAIStaffMarket(copy)).toBeNull();expect(s.aiStaffMarket).toEqual(copy.aiStaffMarket);
  expect(s.aiStaffMarket!.clubs.ash).toBeUndefined();
  for(const id of Object.keys(s.aiStaffMarket!.clubs)){expect(isHuman(s,id)).toBe(false);expect(aiStaffPayroll(s,id)).toBeLessThanOrEqual(aiStaffBudget(s.clubs[id]));}
  expect(staffWageBill(s)).toBe(bill);expect(s.rngState).toBe(rng);expect(Object.values(s.clubs).map(c=>c.balance)).toEqual(balances);migrate(s);expect(s.aiStaffMarket).toBeDefined();
 });
 it('releases a staff member from an unaffordable contract and recruits them into another club only once',()=>{
  const s=game();enableAIStaffMarket(s);const market=s.aiStaffMarket!;
  const ids=Object.keys(market.clubs).filter(id=>market.clubs[id].members.some(m=>m.role==='coach')).sort((a,b)=>s.clubs[b].reputation-s.clubs[a].reputation||a.localeCompare(b));
  const [target,source]=ids,m=market.clubs[source].members.find(m=>m.role==='coach')!;
  m.rating=1;m.wage=staffWage(1);m.contract.expires=today(s);s.clubs[source].balance=0;s.clubs[target].balance=1e9;
  market.clubs[target].members=market.clubs[target].members.filter(x=>x.role!=='coach');
  shift(s,7);expect(progressAIStaffMarket(s,today(s))).toBe(true);expect(market.clubs[source].members.some(x=>x.id===m.id)).toBe(false);
  expect(market.clubs[target].members.some(x=>x.id===m.id)).toBe(true);expect(market.freeAgents.some(x=>x.member.id===m.id)).toBe(false);
  const before=JSON.stringify(market);expect(progressAIStaffMarket(s,today(s))).toBe(false);expect(JSON.stringify(market)).toBe(before);
 });
 it('uses explicit wages in the existing operating expense instead of charging twice',()=>{
  const s=game(),baseline=structuredClone(s);enableAIStaffMarket(s);
  const id=Object.keys(s.aiStaffMarket!.clubs)[0],c=s.clubs[id],legacy=staffPerWeek(c),actual=aiStaffOperatingCost(s,c,legacy);
  expect(actual).toBe(Math.round(legacy/2)+aiStaffPayroll(s,id));expect(aiStaffDevelopmentFactor(s,id)).toBeGreaterThanOrEqual(.98);expect(aiStaffDevelopmentFactor(s,id)).toBeLessThanOrEqual(1.02);
  const date=today(s),delta=dailyOperatingShare(legacy,date)-dailyOperatingShare(actual,date);
  withSquadIndex(s,()=>dailyOperatingFinance(s,date));withSquadIndex(baseline,()=>dailyOperatingFinance(baseline,date));
  // Upkeep is part of the same rounded weekly staff line, so allow one unit of rounding difference.
  expect(Math.abs(s.clubs[id].balance-baseline.clubs[id].balance-delta)).toBeLessThanOrEqual(1);
  expect(s.clubs.ash.balance).toBe(baseline.clubs.ash.balance);
 });
 it('advances staff age annually and retires rather than recirculating expired older employees',()=>{
  const s=game();enableAIStaffMarket(s);const market=s.aiStaffMarket!;
  const id=Object.keys(market.clubs).find(id=>market.clubs[id].members.length>0)!;
  const m=market.clubs[id].members[0];m.age=64;m.anniversary=today(s);m.contract.expires=today(s);
  shift(s,7);expect(progressAIStaffMarket(s,today(s))).toBe(true);
  expect(m.age).toBe(65);expect(market.clubs[id].members.some(x=>x.id===m.id)).toBe(false);
  expect(market.freeAgents.some(x=>x.member.id===m.id)).toBe(false);expect(market.history.some(x=>x.name===m.name&&x.kind==='retired')).toBe(true);
 });
 it('runs a weekly review through daily progression',()=>{
  const s=game();enableAIStaffMarket(s);const first=s.aiStaffMarket!.lastReview;
  for(let i=0;i<8;i++)advanceDay(s);
  expect(s.aiStaffMarket!.lastReview>first).toBe(true);
 });
});

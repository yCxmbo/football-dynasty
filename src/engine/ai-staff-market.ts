/** Opt-in independent-calendar AI backroom market. Never modifies human staff or world RNG. */
import type {Club,GameState} from './types';
import {isHuman} from './humans';
import {createRng} from './rng';
import {generatedNationality} from './nations';
import {nameFor} from './namepools';
import {maxRatingFor,staffWage,type StaffMember} from './staff';
import {staffPersonality,staffProfessionalReputation} from './staff-career';
import {dateOf} from './windows';
export const AI_STAFF_ROLES=['coach','physio','scout'] as const;
export type AIStaffRole=typeof AI_STAFF_ROLES[number];
export interface AIStaffMember extends StaffMember {role:AIStaffRole;contract:{signed:string;expires:string};anniversary:string}
export interface AIStaffDepartment {members:AIStaffMember[]}
export interface AIStaffMove {date:string;clubId:string;name:string;role:AIStaffRole;kind:'hired'|'renewed'|'released'|'retired'|'developed'}
export interface AIStaffMarket {clubs:Record<string,AIStaffDepartment>;freeAgents:{member:AIStaffMember;formerClubId:string}[];history:AIStaffMove[];lastReview:string}
const DAY=86400000;
const addDays=(date:string,n:number)=>new Date(Date.parse(date)+n*DAY).toISOString().slice(0,10);
function hash(value:string){let h=2166136261;for(const c of value)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
const eligible=(s:GameState,c:Club)=>!!c.league&&!c.reserve&&!!s.independentDomesticSeasons?.[c.league]&&!isHuman(s,c.id);
const clubs=(s:GameState)=>Object.values(s.clubs).filter(c=>eligible(s,c)).sort((a,b)=>a.id.localeCompare(b.id));
/** Allocate half the long-standing reputation-based staff allowance to explicit wages. */
export const aiStaffBudget=(c:Club)=>Math.floor(Math.round(c.reputation*c.reputation*55)/2);
export const aiStaffPayroll=(s:GameState,clubId:string)=>s.aiStaffMarket?.clubs[clubId]?.members.reduce((n,m)=>n+m.wage,0)??0;
export function aiStaffOperatingCost(s:GameState,c:Club,legacy:number){
 return s.experimentalIndependentRollover&&s.aiStaffMarket?.clubs[c.id]&&!isHuman(s,c.id)?Math.round(legacy/2)+aiStaffPayroll(s,c.id):legacy;
}
export function aiStaffDevelopmentFactor(s:GameState,clubId:string){
 if(!s.experimentalIndependentRollover||!s.aiStaffMarket||isHuman(s,clubId))return 1;
 const m=s.aiStaffMarket?.clubs[clubId]?.members.find(m=>m.role==='coach');
 return m?1+Math.max(-.02,Math.min(.02,(m.rating-10)*.002)):1;
}
function candidate(s:GameState,c:Club,role:AIStaffRole,date:string,allowance:number,initial:boolean):AIStaffMember|undefined{
 const key=c.id+':'+role+':'+date+':'+(initial?'initial':'market'),rng=createRng(hash(s.seed+':'+key));
 const rating=Math.max(1,Math.min(maxRatingFor(c.reputation),Math.round(maxRatingFor(c.reputation)-4+rng.normal(0,2))));
 let affordable=rating;while(affordable>0&&staffWage(affordable)>allowance)affordable--;
 if(!affordable)return;
 const nationality=generatedNationality(rng,c.country);
 return {id:'ai-staff:'+key,name:nameFor(rng,nationality),nationality,age:rng.int(34,60),role,rating:affordable,wage:staffWage(affordable),
  anniversary:addDays(date,365),contract:{signed:date,expires:addDays(date,initial?90+hash(key)%540:730)}};
}
function note(market:AIStaffMarket,date:string,clubId:string,m:AIStaffMember,kind:AIStaffMove['kind']){
 market.history.unshift({date,clubId,name:m.name,role:m.role,kind});if(market.history.length>100)market.history.length=100;
}
function initialize(s:GameState,c:Club,date:string):AIStaffDepartment{
 const allowance=Math.floor(aiStaffBudget(c)/AI_STAFF_ROLES.length);
 return {members:AI_STAFF_ROLES.flatMap(role=>{const m=candidate(s,c,role,date,allowance,true);return m?[m]:[];})};
}
export function enableAIStaffMarket(s:GameState):string|null{
 if(!s.experimentalIndependentRollover||!s.independentDomesticSeasons)return 'AI staff market requires an independent-calendar career.';
 if(s.aiStaffMarket)return null;
 const date=dateOf(s);
 s.aiStaffMarket={clubs:Object.fromEntries(clubs(s).map(c=>[c.id,initialize(s,c,date)])),freeAgents:[],history:[],lastReview:date};
 return null;
}
/** One shared weekly review; expired staff enter a common pool, then vacancies compete for affordable candidates. */
export function progressAIStaffMarket(s:GameState,date=dateOf(s)):boolean{
 const market=s.aiStaffMarket;if(!s.experimentalIndependentRollover||!market||Date.parse(date)-Date.parse(market.lastReview)<7*DAY)return false;
 market.lastReview=date;
 const active=clubs(s),ids=new Set(active.map(c=>c.id));
 for(const id of Object.keys(market.clubs))if(!ids.has(id))delete market.clubs[id];
 for(const c of active){
  const dept=market.clubs[c.id]??=(initialize(s,c,date));
  for(const m of [...dept.members]){
   if(date>=m.anniversary){m.age++;m.anniversary=addDays(date,365);
    if(m.age<65&&m.rating<20&&hash(m.id+date)%3===0){m.rating++;note(market,date,c.id,m,'developed');}
   }
   if(date<m.contract.expires)continue;
   const payroll=dept.members.reduce((n,x)=>n+x.wage,0),ask=Math.max(m.wage,staffWage(m.rating));
   const wantsMove=staffPersonality(m)==='recognition'&&hash(m.id+date)%3===0||hash(m.id+date)%8===0;
   if(m.age<65&&!wantsMove&&m.rating<=maxRatingFor(c.reputation)&&payroll-m.wage+ask<=aiStaffBudget(c)&&c.balance>=4*(payroll-m.wage+ask)){
    m.wage=ask;m.contract={signed:date,expires:addDays(date,730)};note(market,date,c.id,m,'renewed');
   }else{
    dept.members=dept.members.filter(x=>x.id!==m.id);
    if(m.age<65){market.freeAgents.push({member:m,formerClubId:c.id});note(market,date,c.id,m,'released');}
    else note(market,date,c.id,m,'retired');
   }
  }
 }
 // Bigger clubs bid first, but recruitment remains within the existing weekly wage allowance and cash reserve.
 for(const c of [...active].sort((a,b)=>b.reputation-a.reputation||a.id.localeCompare(b.id))){
  const dept=market.clubs[c.id];
  for(const role of AI_STAFF_ROLES){
   if(dept.members.some(m=>m.role===role))continue;
   const payroll=dept.members.reduce((n,m)=>n+m.wage,0),room=Math.min(aiStaffBudget(c)-payroll,Math.floor(Math.max(0,c.balance)/4)-payroll);
   if(room<staffWage(1))continue;
   const available=market.freeAgents.filter(a=>a.formerClubId!==c.id&&a.member.role===role&&a.member.rating<=maxRatingFor(c.reputation)&&Math.max(a.member.wage,staffWage(a.member.rating))<=room)
    .sort((a,b)=>staffProfessionalReputation(b.member)-staffProfessionalReputation(a.member)||a.member.id.localeCompare(b.member.id))[0];
   const m=available?.member??candidate(s,c,role,date,Math.min(room,Math.floor(aiStaffBudget(c)/AI_STAFF_ROLES.length)),false);
   if(!m)continue;
   m.wage=Math.max(m.wage,staffWage(m.rating));m.contract={signed:date,expires:addDays(date,730)};m.anniversary=addDays(date,365);
   if(available)market.freeAgents=market.freeAgents.filter(a=>a!==available);
   dept.members.push(m);note(market,date,c.id,m,'hired');
  }
 }
 // Bound unused candidates; older released employees leave the simulated pool after one year.
 market.freeAgents=market.freeAgents.filter(a=>Date.parse(date)-Date.parse(a.member.contract.expires)<365*DAY).slice(-600);
 return true;
}

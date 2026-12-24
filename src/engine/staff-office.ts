import { ALL_STAFF_ROLES, ROLES, employedStaff, hire, maxRatingFor, renewStaff, specialistSkills, staffAskingWage, staffDaysLeft, staffWage, staffWageBill, type StaffMember, type StaffRole, type StaffOffer } from './staff';
import { dateOf } from './windows';
import { createRng } from './rng';
import { generatedNationality } from './nations';
import { nameFor } from './namepools';
import type { GameState } from './types';

const DAY=86_400_000;
const addDays=(date:string,n:number)=>new Date(Date.parse(date)+n*DAY).toISOString().slice(0,10);
export interface StaffAdvert { role:StaffRole; posted:string; closes:string; fee:number; id:string; recruitment:number }
export interface StaffDraft { directorId:string; role:StaffRole; memberId:string; kind:'hire'|'renew'; date:string; offer:StaffOffer }
export type TechnicalAuthorityMode='approval'|'renewals'|'vacancies'|'both';
export interface TechnicalAuthority {directorId:string;mode:Exclude<TechnicalAuthorityMode,'approval'>;weeklyIncreaseLimit:number}
export interface DelegatedStaffAction {date:string;directorId:string;memberName:string;role:StaffRole;kind:'hire'|'renew';wage:number;increase:number}
export interface StaffOffice { clubId:string; weekly:boolean; wageShare:10|25|50; lastReview?:string; authority?:TechnicalAuthority; delegatedHistory?:DelegatedStaffAction[]; draft?:StaffDraft; advert?:StaffAdvert; lastAdvert?:Partial<Record<StaffRole,string>>; lastResult?:{memberName:string;kind:'hire'|'renew';date:string} }
export function staffOfficeOf(s:GameState){return s.staffOffice?.clubId===s.userClubId?s.staffOffice:undefined;}
function office(s:GameState):StaffOffice{return staffOfficeOf(s)??(s.staffOffice={clubId:s.userClubId,weekly:false,wageShare:25});}
export const staffAdvertFee=(s:GameState)=>Math.max(1000,Math.round(s.clubs[s.userClubId].reputation*100));
const validRole=(role:StaffRole)=>ALL_STAFF_ROLES.some(r=>r.role===role);
export function staffAdvertBlock(s:GameState,role:StaffRole):string|undefined{
  if(!validRole(role))return 'Choose a valid staff position.';
  const o=staffOfficeOf(s);
  if(o?.advert)return 'A staff advertisement is already active.';
  const last=o?.lastAdvert?.[role];
  if(last&&Date.parse(dateOf(s))-Date.parse(last)<30*DAY)return 'Wait 30 days before advertising this role again.';
  if(s.clubs[s.userClubId].balance<staffAdvertFee(s))return 'The club cannot afford the job advertisement.';
}
export function postStaffAdvert(s:GameState,role:StaffRole):string|null{
  const why=staffAdvertBlock(s,role);if(why)return why;
  const o=office(s),posted=dateOf(s),fee=staffAdvertFee(s),director=s.staff?.technicalDirector;
  const recruitment=director?specialistSkills(director)[0]?.rating??director.rating:0;
  o.advert={role,posted,closes:addDays(posted,7),fee,id:`advert:${s.userClubId}:${role}:${posted}`,recruitment};
  (o.lastAdvert??={})[role]=posted;
  s.clubs[s.userClubId].balance-=fee;if(s.ledger)s.ledger.expenses.staff+=fee;
  return null;
}
/** Replies are deterministic, bounded by club attraction, and do not alter world RNG. */
export function progressStaffAdvert(s:GameState):{role:StaffRole;count:number}|undefined{
  const o=staffOfficeOf(s),a=o?.advert;
  if(!o||!a||dateOf(s)<a.closes)return;
  let h=s.seed|0;for(const ch of a.id)h=Math.imul(h^ch.charCodeAt(0),16777619);
  const rng=createRng(h),club=s.clubs[s.userClubId],max=maxRatingFor(club.reputation),pool=s.staffPool??=[];
  const occupied=new Set([...employedStaff(s),...pool].map(m=>m.id));
  let count=0;
  for(let i=0;i<3;i++){
    const id=a.id+':'+i;if(occupied.has(id))continue;
    const nationality=generatedNationality(rng,rng.chance(0.75)?club.country:undefined);
    const rating=Math.max(2,Math.min(max,Math.round(rng.normal(max-4+a.recruitment*0.15,2))));
    pool.push({id,name:nameFor(rng,nationality),nationality,age:rng.int(34,64),role:a.role,rating,wage:staffWage(rating)});
    count++;
  }
  delete o.advert;return {role:a.role,count};
}
export function setTechnicalMandate(s:GameState,weekly:boolean,wageShare:10|25|50):string|null{
  if(!s.staff?.technicalDirector)return 'Appoint a technical director first.';
  if(![10,25,50].includes(wageShare)||typeof weekly!=='boolean')return 'Choose valid staff responsibilities.';
  const o=office(s);o.weekly=weekly;o.wageShare=wageShare;return null;
}
export const technicalWageLimit=(s:GameState)=>Math.floor(staffWageBill(s)*(staffOfficeOf(s)?.wageShare??25)/100);
/** An authority is bound to the currently employed director; legacy saves remain approval-only. */
export function technicalAuthorityOf(s:GameState):TechnicalAuthority|undefined{
  const a=staffOfficeOf(s)?.authority;return a?.directorId===s.staff?.technicalDirector?.id?a:undefined;
}
export function setTechnicalAuthority(s:GameState,mode:TechnicalAuthorityMode):string|null{
  const td=s.staff?.technicalDirector;if(!td)return 'Appoint a technical director first.';
  if(!['approval','renewals','vacancies','both'].includes(mode))return 'Choose valid staff responsibilities.';
  const o=office(s);
  if(mode==='approval'){delete o.authority;return null;}
  o.authority={directorId:td.id,mode,weeklyIncreaseLimit:technicalWageLimit(s)};
  o.weekly=true;return null;
}
/** Rolling 30-day spending is charged as incremental weekly wage commitments, even if staff later leave. */
export function delegatedStaffBudget(s:GameState){
  const a=technicalAuthorityOf(s),date=dateOf(s);
  const limit=a?Math.min(a.weeklyIncreaseLimit,technicalWageLimit(s)):0;
  const used=(staffOfficeOf(s)?.delegatedHistory??[]).filter(x=>x.date<=date&&Date.parse(date)-Date.parse(x.date)<30*DAY).reduce((n,x)=>n+x.increase,0);
  return {limit,used,remaining:Math.max(0,limit-used)};
}
function canDelegate(s:GameState,d:StaffDraft){
  const a=technicalAuthorityOf(s);
  if(!a||!staffOfficeOf(s)?.weekly||d.directorId!==a.directorId||technicalDraftBlock(s,d))return false;
  if(d.kind==='hire'&&(a.mode!=='vacancies'&&a.mode!=='both'||!ROLES.some(r=>r.role===d.role)))return false;
  if(d.kind==='renew'&&(a.mode!=='renewals'&&a.mode!=='both'||d.role==='technicalDirector'))return false;
  const increase=Math.max(0,d.offer.wage-(s.staff?.[d.role]?.wage??0));
  // Keep an additional four weeks of total staff payroll in cash, even for zero-increase renewals.
  return increase<=delegatedStaffBudget(s).remaining&&s.clubs[s.userClubId].balance>=4*(staffWageBill(s)+increase);
}
function affordable(s:GameState,offer:StaffOffer,current?:StaffMember){
  const increase=Math.max(0,offer.wage-(current?.wage??0));
  return increase<=technicalWageLimit(s)&&s.clubs[s.userClubId].balance>=increase*8;
}
export function buildTechnicalDraft(s:GameState,role:StaffRole):StaffDraft|string{
  const td=s.staff?.technicalDirector;
  if(!td)return 'Appoint a technical director first.';
  if(!validRole(role)||role==='technicalDirector')return 'Choose another staff position.';
  const date=dateOf(s),current=s.staff?.[role];
  if(current){
    if(staffDaysLeft(s,current)>90)return 'This staff contract does not expire within 90 days.';
    const offer={years:2,wage:staffAskingWage(current)};
    if(!affordable(s,offer,current))return 'The proposal exceeds the staff wage limit.';
    return {directorId:td.id,role,memberId:current.id,kind:'renew',date,offer};
  }
  const top=maxRatingFor(s.clubs[s.userClubId].reputation),skill=specialistSkills(td)[1]?.rating??td.rating;
  const candidates=(s.staffPool??[]).filter(m=>m.role===role&&m.rating<=top&&affordable(s,{years:2,wage:m.wage})).sort((a,b)=>
    (b.rating-b.wage/10000*(21-skill)/20)-(a.rating-a.wage/10000*(21-skill)/20)||a.id.localeCompare(b.id));
  const m=candidates[0];if(!m)return 'No affordable candidate for this role.';
  return {directorId:td.id,role,memberId:m.id,kind:'hire',date,offer:{years:2,wage:m.wage}};
}
export function prepareTechnicalDraft(s:GameState,role:StaffRole):string|null{
  const d=buildTechnicalDraft(s,role);if(typeof d==='string')return d;office(s).draft=d;return null;
}
export function technicalDraftBlock(s:GameState,d:StaffDraft):string|undefined{
  if(s.staff?.technicalDirector?.id!==d.directorId)return 'The technical director is no longer employed.';
  if(Date.parse(dateOf(s))-Date.parse(d.date)>7*DAY)return 'This staff proposal has expired.';
  const current=s.staff?.[d.role];
  if(d.kind==='hire'){
    const m=s.staffPool?.find(x=>x.id===d.memberId&&x.role===d.role);
    if(current||!m||m.rating>maxRatingFor(s.clubs[s.userClubId].reputation)||m.wage>d.offer.wage)return 'The recommended candidate or vacancy is no longer available.';
  }else if(!current||current.id!==d.memberId||staffDaysLeft(s,current)>90||staffAskingWage(current)>d.offer.wage)return 'The staff contract has changed.';
  if(!affordable(s,d.offer,current))return 'The proposal exceeds the staff wage limit.';
}
export function discardTechnicalDraft(s:GameState){const o=staffOfficeOf(s);if(o)delete o.draft;}
export function approveTechnicalDraft(s:GameState):string|null{
  const o=staffOfficeOf(s),d=o?.draft;if(!o||!d)return 'There is no staff proposal to approve.';
  const why=technicalDraftBlock(s,d);if(why)return why;
  const m=d.kind==='hire'?s.staffPool?.find(x=>x.id===d.memberId):s.staff?.[d.role];
  if(!m)return 'The recommended candidate or vacancy is no longer available.';
  const err=d.kind==='hire'?hire(s,m.id,d.offer):renewStaff(s,m.id,d.offer);if(err)return err;
  o.lastResult={memberName:m.name,kind:d.kind,date:dateOf(s)};delete o.draft;return null;
}
/** Weekly reviews prioritize expiring contracts and vacancies in essential roles. Optional hires are on request. */
export function technicalReviewDay(s:GameState):(StaffDraft&{autoExecuted?:boolean})|undefined{
  const o=staffOfficeOf(s);if(!o?.weekly||!s.staff?.technicalDirector||o.draft)return;
  const date=dateOf(s);if(o.lastReview&&Date.parse(date)-Date.parse(o.lastReview)<7*DAY)return;
  o.lastReview=date;
  const roles=[...employedStaff(s).filter(m=>m.role!=='technicalDirector'&&s.staff?.[m.role]?.id===m.id&&staffDaysLeft(s,m)<=90).sort((a,b)=>staffDaysLeft(s,a)-staffDaysLeft(s,b)).map(m=>m.role),...ROLES.filter(r=>!s.staff?.[r.role]).map(r=>r.role)];
  let fallback:StaffDraft|undefined;
  for(const role of new Set(roles)){
    const d=buildTechnicalDraft(s,role);if(typeof d==='string')continue;
    fallback??=d;
    if(canDelegate(s,d)){
      o.draft=d;
      const increase=Math.max(0,d.offer.wage-(s.staff?.[d.role]?.wage??0));
      const err=approveTechnicalDraft(s);
      if(!err&&o.lastResult){
        o.delegatedHistory=[{date,directorId:d.directorId,memberName:o.lastResult.memberName,role:d.role,kind:d.kind,wage:d.offer.wage,increase},...(o.delegatedHistory??[])].slice(0,24);
        return {...d,autoExecuted:true};
      }
      return d; // A failed signing stays pending for explicit review.
    }
  }
  // Only present a manual proposal when no authorized action is possible this week.
  if(fallback)o.draft=fallback;
  return fallback;
}

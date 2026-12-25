/** Optional manual staff talks: deterministic counteroffers, bounded patience, explicit signing. */
import type {GameState} from './types';
import {employedStaff,hire,hireRecruitmentScout,maxRatingFor,maxRecruitmentScouts,renewStaff,staffAskingWage,staffContract,staffOfferExpiry,type StaffMember,type StaffOffer,type StaffRole} from './staff';
import {staffPersonality} from './staff-career';
import {dateOf} from './windows';

export type StaffTalkKind='hire'|'scout'|'renew';
export type StaffTalkRound={offer:StaffOffer;status:'counter'|'accepted'|'rejected';counter?:StaffOffer};
export interface StaffTalk {memberId:string;memberName:string;kind:StaffTalkKind;role:StaffRole;incumbentId?:string;contractExpiry?:string;started:string;expires:string;rounds:StaffTalkRound[];agreed?:StaffOffer}
export interface StaffTalkResult {memberId:string;memberName:string;kind:StaffTalkKind;date:string;status:'signed'|'walked'|'withdrawn'|'expired';rounds:number;lastOffer?:StaffOffer}
export interface StaffTalkDesk {clubId:string;active?:StaffTalk;history:StaffTalkResult[]}
const DAY=86400000;
const addDays=(d:string,n:number)=>new Date(Date.parse(d)+n*DAY).toISOString().slice(0,10);
export const staffTalkDesk=(s:GameState)=>s.staffTalks?.clubId===s.userClubId?s.staffTalks:undefined;
function deskOf(s:GameState):StaffTalkDesk{return staffTalkDesk(s)??(s.staffTalks={clubId:s.userClubId,history:[]});}
export function staffTalkMember(s:GameState,t:StaffTalk):StaffMember|undefined{
 return t.kind==='renew'?employedStaff(s).find(m=>m.id===t.memberId):s.staffPool?.find(m=>m.id===t.memberId);
}
export const staffTalkBase=(m:StaffMember,kind:StaffTalkKind)=>kind==='renew'?staffAskingWage(m):m.wage;
function availability(s:GameState,m:StaffMember|undefined,kind:StaffTalkKind):string|undefined{
 if(!m)return 'The staff member is no longer available for talks.';
 if(kind==='renew'){
  if(staffContract(s,m).expires<=dateOf(s))return 'The staff contract has expired.';
  if(staffOfferExpiry(s,3)<=staffContract(s,m).expires)return 'The offer must extend the existing contract.';
 }else{
  if(m.rating>maxRatingFor(s.clubs[s.userClubId].reputation))return 'Wants a bigger club';
  if(kind==='scout'&&(m.role!=='scout'||(s.recruitmentScouts??[]).length>=maxRecruitmentScouts(s)))return 'The recruitment department has no vacant scout positions.';
 }
}
export function staffTalkBlock(s:GameState,t:StaffTalk):string|undefined{
 if(dateOf(s)>t.expires)return 'These staff talks have expired.';
 const m=staffTalkMember(s,t),why=availability(s,m,t.kind);if(why||!m)return why;
 if(m.role!==t.role||t.kind==='hire'&&s.staff?.[m.role]?.id!==t.incumbentId||t.kind==='renew'&&staffContract(s,m).expires!==t.contractExpiry)return 'The staffing situation changed. Open fresh talks.';
}
function close(s:GameState,status:StaffTalkResult['status']){
 const d=deskOf(s),a=d.active;if(!a)return;
 d.history=[{memberId:a.memberId,memberName:a.memberName,kind:a.kind,date:status==='expired'?a.expires:dateOf(s),status,rounds:a.rounds.length,lastOffer:a.rounds[a.rounds.length-1]?.offer},...d.history].slice(0,24);delete d.active;
}
export function startStaffTalk(s:GameState,id:string,kind:StaffTalkKind):string|null{
 if(!['hire','scout','renew'].includes(kind))return 'Choose valid staff contract terms.';
 const existing=staffTalkDesk(s)?.active;
 if(existing&&dateOf(s)<=existing.expires)return 'Finish or withdraw the current staff talks first.';
 if(existing)close(s,'expired');
 const m=kind==='renew'?employedStaff(s).find(m=>m.id===id):s.staffPool?.find(m=>m.id===id);
 const block=availability(s,m,kind);if(block||!m)return block??'The staff member is no longer available for talks.';
 const recent=staffTalkDesk(s)?.history.find(h=>h.memberId===id);
 if(recent&&recent.status!=='signed'&&Date.parse(dateOf(s))-Date.parse(recent.date)<14*DAY)return 'Wait 14 days before reopening talks with this staff member.';
 const date=dateOf(s),expires=kind==='renew'?addDays(staffContract(s,m).expires,-1):addDays(date,7);
 const end=addDays(date,7);
 deskOf(s).active={memberId:id,memberName:m.name,kind,role:m.role,incumbentId:kind==='hire'?s.staff?.[m.role]?.id:undefined,contractExpiry:kind==='renew'?staffContract(s,m).expires:undefined,started:date,expires:expires<end?expires:end,rounds:[]};
 return null;
}
/** Preferences affect the wage needed for each term; concessions never undercut the normal asking wage. */
export function staffTalkQuote(s:GameState,t:StaffTalk,years:number,concessions=t.rounds.length):StaffOffer|undefined{
 const m=staffTalkMember(s,t);if(!m||![1,2,3].includes(years)||t.kind==='renew'&&staffOfferExpiry(s,years)<=staffContract(s,m).expires)return;
 const personality=staffPersonality(m),base=staffTalkBase(m,t.kind);
 const premium=personality==='security'?(3-years)*.05:personality==='development'?(years===1?.05:0):.08;
 return {years,wage:Math.ceil(base*(1+Math.max(0,premium-Math.min(2,concessions)*.02)))};
}
function counteroffer(s:GameState,t:StaffTalk,concessions:number):StaffOffer|undefined{
 const m=staffTalkMember(s,t);if(!m)return;
 const preferred=staffPersonality(m)==='security'?3:2;
 return [preferred,3,2,1].map(y=>staffTalkQuote(s,t,y,concessions)).find((q):q is StaffOffer=>!!q);
}
export function submitStaffTalkOffer(s:GameState,offer:StaffOffer):string|null{
 const d=staffTalkDesk(s),t=d?.active;if(!t)return 'No active staff talks.';
 const why=staffTalkBlock(s,t);if(why)return why;
 if(t.agreed)return 'The staff member has already agreed to terms.';
 const m=staffTalkMember(s,t)!;
 if(!Number.isSafeInteger(offer.wage)||offer.wage<=0||offer.wage>staffTalkBase(m,t.kind)*2||![1,2,3].includes(offer.years))return 'Choose valid staff contract terms.';
 const quote=staffTalkQuote(s,t,offer.years);
 if(!quote)return 'The offer must extend the existing contract.';
 if(offer.wage>=quote.wage){t.rounds.push({offer:{...offer},status:'accepted'});t.agreed={...offer};return null;}
 if(t.rounds.length>=2){t.rounds.push({offer:{...offer},status:'rejected'});close(s,'walked');return null;}
 t.rounds.push({offer:{...offer},status:'counter',counter:counteroffer(s,t,t.rounds.length+1)});return null;
}
/** Existing engine validation is authoritative at signing, including hiring cost and wage headroom. */
export function signStaffTalk(s:GameState):string|null{
 const t=staffTalkDesk(s)?.active;if(!t?.agreed)return 'No agreed staff contract to sign.';
 const why=staffTalkBlock(s,t);if(why)return why;
 const quote=staffTalkQuote(s,t,t.agreed.years,Math.max(0,t.rounds.length-1));
 if(!quote||t.agreed.wage<quote.wage)return 'The agreed staff terms are no longer valid.';
 const err=t.kind==='renew'?renewStaff(s,t.memberId,t.agreed):t.kind==='scout'?hireRecruitmentScout(s,t.memberId,t.agreed):hire(s,t.memberId,t.agreed);
 if(err)return err;close(s,'signed');return null;
}
export function withdrawStaffTalk(s:GameState){const t=staffTalkDesk(s)?.active;if(t)close(s,dateOf(s)>t.expires?'expired':'withdrawn');}

/** Expiry is resolved once on the daily manager update, preserving the dated history. */
export function progressStaffTalks(s:GameState):StaffTalkResult|undefined{
 const t=staffTalkDesk(s)?.active;if(!t||dateOf(s)<=t.expires)return;
 close(s,'expired');return staffTalkDesk(s)?.history[0];
}

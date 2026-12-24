import {prioritizeDirectorTargets} from './recruitment-meetings';
import { recruitmentRanking } from './recruitment-analysis';
import { agentDemand } from './deals';
import { isHuman } from './humans';
import { specialistSkills } from './staff';
import { askingPrice, expectedRole, knowledgeOf, makeOffer, offerBlocked, sellerStrategy, wageBill, wageDemand, windowOpen, type OfferTerms, type OfferOutcome } from './transfers';
import type { GameState, Player } from './types';
import { dateOf } from './windows';

export type DirectorMode='manual'|'weekly';
export type DirectorShare=25|50|100;
export interface DirectorMandate { mode:DirectorMode; feeShare:DirectorShare; wageShare:DirectorShare }
export interface DirectorDraft { playerId:string; sellerId:string; staffId:string; date:string; terms:OfferTerms }
export interface DirectorRecruitment { clubId:string; mandate:DirectorMandate; lastReview?:string; draft?:DirectorDraft; lastResult?:{playerId:string;date:string;outcome:OfferOutcome} }
export const DEFAULT_MANDATE:DirectorMandate={mode:'manual',feeShare:50,wageShare:25};
const DAY=86_400_000;
export function directorOf(s:GameState):DirectorRecruitment|undefined{
  return s.directorRecruitment?.clubId===s.userClubId?s.directorRecruitment:undefined;
}
function stateOf(s:GameState):DirectorRecruitment{
  return directorOf(s)??(s.directorRecruitment={clubId:s.userClubId,mandate:{...DEFAULT_MANDATE}});
}
export function setDirectorMandate(s:GameState,m:DirectorMandate):string|null{
  if(!s.staff?.directorOfFootball)return 'Appoint a director of football first.';
  if(!['manual','weekly'].includes(m.mode)||![25,50,100].includes(m.feeShare)||![25,50,100].includes(m.wageShare))return 'Choose valid director responsibilities.';
  const d=stateOf(s);d.mandate={...m};return null;
}
export function directorLimits(s:GameState,m=directorOf(s)?.mandate??DEFAULT_MANDATE){
  const c=s.clubs[s.userClubId];
  return {cash:Math.floor(Math.max(0,Math.min(c.balance,c.transferBudget))*m.feeShare/100),
    wage:Math.floor(Math.max(0,c.wageBudget-wageBill(s))*m.wageShare/100)};
}
export function directorCandidates(s:GameState):Player[]{
  const reports=new Map<string,number>();
  for(const r of s.network?.recs??[]){const grade=r.grade==='A'?3:r.grade==='B'?2:1;reports.set(r.playerId,Math.max(grade,reports.get(r.playerId)??0));}
  const ids=[...new Set([...s.shortlist,...reports.keys()])];
  return ids.map(id=>s.players[id]).filter((p):p is Player=>!!p&&eligible(s,p)).sort((a,b)=>(reports.get(b.id)??0)-(reports.get(a.id)??0)||knowledgeOf(s,b)-knowledgeOf(s,a)||a.id.localeCompare(b.id));
}
function eligible(s:GameState,p:Player){
  return p.clubId!==s.userClubId&&!isHuman(s,p.clubId)&&!p.loan&&!p.preContract&&!p.id.startsWith('nt-')
    &&knowledgeOf(s,p)>=60&&!s.negotiations[p.id]?.blockedUntilWindow&&!s.contests?.[p.id];
}
function available(s:GameState,p:Player){
  return eligible(s,p)&&(s.shortlist.includes(p.id)||!!s.network?.recs.some(r=>r.playerId===p.id));
}
function withinLimits(s:GameState,t:OfferTerms){
  const l=directorLimits(s);
  return t.fee+t.agentFee+t.signingBonus<=l.cash&&t.wage<=l.wage;
}
export function buildDirectorDraft(s:GameState,playerId:string):DirectorDraft|string{
  const director=s.staff?.directorOfFootball,p=s.players[playerId];
  if(!director)return 'Appoint a director of football first.';
  if(!windowOpen(s))return 'The transfer window is closed.';
  if(!p||!available(s,p))return 'Choose an available target with at least 60% scouting knowledge.';
  const skills=specialistSkills(director),negotiation=skills[0]?.rating??director.rating;
  const ask=askingPrice(s,p);
  const margin=0.09-negotiation*0.0035; // higher skill reduces the premium, not the seller's acceptance floor
  let fee=ask?Math.ceil(ask*(sellerStrategy(s,p).acceptance+margin)/1000)*1000:0;
  if(ask&&p.releaseClause&&p.releaseClause<fee)fee=p.releaseClause;
  const wage=Math.ceil(wageDemand(s,p)*(1.06-negotiation*0.002)/100)*100;
  const terms:OfferTerms={fee,upfront:100,months:0,appearanceFee:0,goalBonus:0,sellOn:0,wage,years:p.age>=32?2:3,signingBonus:0,releaseClause:0,agentFee:agentDemand(p,fee,s),role:expectedRole(s,p),contractType:p.age<=19?'youth':'full-time'};
  if(!withinLimits(s,terms))return 'The proposed deal exceeds the director spending limits.';
  const blocked=offerBlocked(s,p,terms);if(blocked)return blocked;
  return {playerId:p.id,sellerId:p.clubId,staffId:director.id,date:dateOf(s),terms};
}
/** Drafts do not consume budgets, change negotiations, or create offers. */
export function prepareDirectorDraft(s:GameState,playerId:string):string|null{
  const draft=buildDirectorDraft(s,playerId);
  if(typeof draft==='string')return draft;
  stateOf(s).draft=draft;return null;
}
export function directorDraftBlock(s:GameState,d:DirectorDraft):string|undefined{
  if(s.staff?.directorOfFootball?.id!==d.staffId)return 'The director who prepared this offer is no longer employed.';
  const p=s.players[d.playerId];
  if(!p||p.clubId!==d.sellerId||!available(s,p))return 'The target is no longer available for this proposal.';
  if(!windowOpen(s))return 'The transfer window is closed.';
  if(Date.parse(dateOf(s))-Date.parse(d.date)>7*DAY)return 'This director proposal has expired. Request a fresh offer.';
  if(d.terms.upfront!==100||d.terms.appearanceFee||d.terms.goalBonus||d.terms.sellOn||d.terms.swapPlayerId)return 'Choose valid director responsibilities.';
  if(!withinLimits(s,d.terms))return 'The proposed deal exceeds the director spending limits.';
  return offerBlocked(s,p,d.terms);
}
export function discardDirectorDraft(s:GameState){const d=directorOf(s);if(d)delete d.draft;}
/** Only this explicit manager action can submit a director draft. Revalidate current club, staff, budget and eligibility. */
export function submitDirectorDraft(s:GameState):string|null{
  const d=directorOf(s),draft=d?.draft;
  if(!d||!draft)return 'There is no director proposal to submit.';
  const blocked=directorDraftBlock(s,draft);if(blocked)return blocked;
  const outcome=makeOffer(s,draft.playerId,draft.terms);
  d.lastResult={playerId:draft.playerId,date:dateOf(s),outcome};delete d.draft;
  return null;
}
/** Optional weekly responsibility: choose one affordable known target; never sign or replace a valid awaiting draft. */
export function directorReviewDay(s:GameState):DirectorDraft|undefined{
  const d=directorOf(s),director=s.staff?.directorOfFootball;
  if(!d||!director||d.mandate.mode!=='weekly'||!windowOpen(s))return;
  if(d.draft)return; // preserve the manager's queue, even when stale, until reviewed or discarded
  const date=dateOf(s);
  if(d.lastReview&&Date.parse(date)-Date.parse(d.lastReview)<7*DAY)return;
  d.lastReview=date;
  const planning= specialistSkills(director)[1]?.rating??director.rating;
  const candidates=directorCandidates(s);
  const ranked=s.staff?.recruitmentAnalyst?recruitmentRanking(s,candidates):[];
  const ids=prioritizeDirectorTargets(s,ranked.length?ranked.map(r=>r.playerId):candidates.map(p=>p.id));
  for(const id of ids.slice(0,Math.min(40,10+planning*2))){
    const p=s.players[id];if(!p)continue;
    // Avoid repeated bids after rejection until the manager deliberately requests another proposal.
    if(d.lastResult?.playerId===p.id||s.negotiations[p.id]?.lastResponse)continue;
    const draft=buildDirectorDraft(s,p.id);
    if(typeof draft==='string')continue;
    d.draft=draft;return draft;
  }
}

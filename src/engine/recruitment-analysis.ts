/** Formation-aware planning and confidence-bounded comparisons. Reports are advisory, not transfer offers. */
import { slotsOf } from './match';
import { specialistSkills } from './staff';
import { askingPrice, knowledgeOf, seenRange, wageBill, wageDemand } from './transfers';
import { agentDemand } from './deals';
import { contractSeasonYear } from './contract-years';
import type { GameState, Player } from './types';

export type NeedPriority='urgent'|'cover'|'stable';
export interface SquadNeed { position:string; starters:number; target:number; depth:number; secure:number; departures:number; benchmark?:number; priority:NeedPriority }
export interface TargetAnalysis { playerId:string; position:string; age:number; knowledge:number; abilityRange:[number,number]; potentialRange:[number,number]; fee:number; agentFee:number; wage:number; affordable:boolean; apps:number; averageRating?:number; need:NeedPriority|'outside'; score:number }
/** Group wingbacks/fullbacks and wide midfielders/wingers on the same flank; never count a player twice. */
export function recruitmentPosition(pos:string){return ({LWB:'LB',RWB:'RB',LM:'LW',RM:'RW'} as Record<string,string>)[pos]??pos;}
export function squadNeeds(s:GameState):SquadNeed[]{
  const counts=new Map<string,number>();
  for(const slot of slotsOf(s.formation)){const pos=recruitmentPosition(slot);counts.set(pos,(counts.get(pos)??0)+1);}
  const year=contractSeasonYear(s,s.userClubId);
  const squad=Object.values(s.players).filter(p=>p.clubId===s.userClubId&&p.squad==='First team'&&!p.id.startsWith('nt-'));
  return [...counts].map(([position,starters]):SquadNeed=>{
    const group=squad.filter(p=>recruitmentPosition(p.pos)===position);
    const secure=group.filter(p=>!p.loan&&!p.preContract&&!p.retirementPlan&&p.contractEnd>year);
    const target=starters*2;
    const best=group.map(p=>p.ability).sort((a,b)=>b-a).slice(0,starters);
    return {position,starters,target,depth:group.length,secure:secure.length,departures:group.length-secure.length,
      benchmark:best.length?Math.round(best.reduce((n,v)=>n+v,0)/best.length):undefined,
      priority:group.length<starters||secure.length<starters?'urgent':group.length<target||secure.length<target?'cover':'stable'};
  }).sort((a,b)=>priorityOrder(a.priority)-priorityOrder(b.priority)||a.secure/a.target-b.secure/b.target||a.position.localeCompare(b.position));
}
const priorityOrder=(p:NeedPriority)=>({urgent:0,cover:1,stable:2}[p]);
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
/** Analyze up to 60 already-known targets, never search hidden world ability or manufacture match data. */
export function recruitmentRanking(s:GameState,targets:readonly Player[],needs=squadNeeds(s)):TargetAnalysis[]{
  const analyst=s.staff?.recruitmentAnalyst;if(!analyst)return [];
  const skills=specialistSkills(analyst),planning=skills[0]?.rating??analyst.rating,assessment=skills[1]?.rating??analyst.rating;
  const club=s.clubs[s.userClubId],cash=Math.max(0,Math.min(club.balance,club.transferBudget)),wageRoom=Math.max(0,club.wageBudget-wageBill(s));
  const byPos=new Map(needs.map(n=>[n.position,n]));
  const eligible=targets.filter(p=>p.clubId!==s.userClubId&&knowledgeOf(s,p)>=60&&!p.loan&&!p.preContract&&!p.id.startsWith('nt-'));
  return [...new Map(eligible.map(p=>[p.id,p])).values()].slice(0,60).map(p=>{
    const position=recruitmentPosition(p.pos),need=byPos.get(position),knowledge=knowledgeOf(s,p);
    const abilityRange=seenRange(p.ability,knowledge),potentialRange=seenRange(p.potential,knowledge);
    const fee=askingPrice(s,p),agentFee=agentDemand(p,fee,s),wage=wageDemand(s,p);
    const affordable=fee+agentFee<=cash&&wage<=wageRoom;
    const apps=p.current.apps,averageRating=apps>=5?Math.round(p.current.ratingSum/apps*100)/100:undefined;
    // Bias toward the lower confidence bound instead of treating uncertain CA as known.
    const upgrade=need?.benchmark===undefined?0:abilityRange[0]-need.benchmark;
    const urgency=need?.priority==='urgent'?30:need?.priority==='cover'?20:need?8:0;
    const improvement=clamp(15+upgrade*0.6,0,30);
    const sample=averageRating===undefined?0:clamp((averageRating-6.5)*7,-8,8)*Math.min(1,apps/15)*(0.5+assessment/40);
    const cost=affordable?12+8*(1-clamp((fee+agentFee)/Math.max(1,cash),0,1)):0;
    const confidence=knowledge/10,prospect=p.age<=23?clamp((potentialRange[0]-abilityRange[1])/5,0,8):0;
    const score=clamp(Math.round(urgency*(0.75+planning/40)+improvement+sample+cost+confidence+prospect),0,100);
    return {playerId:p.id,position,age:p.age,knowledge,abilityRange,potentialRange,fee,agentFee,wage,affordable,apps,averageRating,need:need?.priority??'outside',score} as TargetAnalysis;
  }).sort((a,b)=>Number(b.affordable)-Number(a.affordable)||b.score-a.score||b.knowledge-a.knowledge||a.playerId.localeCompare(b.playerId));
}

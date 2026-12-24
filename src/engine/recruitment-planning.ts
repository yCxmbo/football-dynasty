/** Advisory squad projections: no simulated renewals, signings or player development. */
import { slotsOf } from './match';
import { contractSeasonYear } from './contract-years';
import { recruitmentPosition, type NeedPriority, type SquadNeed } from './recruitment-analysis';
import type { GameState, Player } from './types';

export type PlanningHorizon=0|1|2;
export type DepartureReason='loan'|'pre-contract'|'retirement'|'contract';
export interface PlanningSlot { position:string; starter:boolean; playerId?:string; secondary:boolean }
export interface PlanningLine { position:string; starters:number; target:number; startingCoverage:number; coverage:number; secondary:number; priority:NeedPriority }
export interface SquadProjection { year:number; horizon:PlanningHorizon; slots:PlanningSlot[]; lines:PlanningLine[]; departures:{playerId:string;position:string;reason:DepartureReason}[] }
function suitability(p:Player,position:string):number{
  if(recruitmentPosition(p.pos)===position)return 3;
  let score=0;
  for(const [pos,familiarity] of Object.entries(p.positions??{})){
    if(recruitmentPosition(pos)!==position)continue;
    score=Math.max(score,familiarity==='natural'?2:familiarity==='accomplished'?1:0);
  }
  return score;
}
function departure(p:Player,year:number,horizon:PlanningHorizon):DepartureReason|undefined{
  if(horizon===0)return;
  // Incoming loans are not assumed to be extended; pre-contract commitments are not reversible.
  if(p.loan)return 'loan';
  if(p.preContract)return 'pre-contract';
  if(p.retirementPlan?.clubId===p.clubId&&p.retirementPlan.season<year)return 'retirement';
  if(p.contractEnd<year)return 'contract';
}
/** Maximum-cardinality matching, starters before reserves. Each player occupies at most one slot.
 * Natural/primary positions are preferred, but an augmenting path may move a versatile player
 * if that fills another vacancy without leaving an existing slot empty. */
export function allocatePlanningSlots(positions:readonly string[],players:readonly Player[]):PlanningSlot[]{
  const base=positions.map(recruitmentPosition);
  const slots:PlanningSlot[]=[...base.map(position=>({position,starter:true,secondary:false})),...base.map(position=>({position,starter:false,secondary:false}))];
  const candidates=slots.map(slot=>players.map(p=>({p,fit:suitability(p,slot.position)})).filter(x=>x.fit>0)
    .sort((a,b)=>b.fit-a.fit||b.p.ability-a.p.ability||a.p.id.localeCompare(b.p.id)));
  const assigned=new Map<string,number>();
  function fill(index:number,visited:Set<string>):boolean{
    for(const {p,fit} of candidates[index]){
      if(visited.has(p.id))continue;
      visited.add(p.id);
      const previous=assigned.get(p.id);
      if(previous!==undefined&&!fill(previous,visited))continue;
      slots[index].playerId=p.id;slots[index].secondary=fit<3;
      assigned.set(p.id,index);return true;
    }
    return false;
  }
  for(const starter of [true,false]){
    const order=slots.map((slot,i)=>({slot,i})).filter(x=>x.slot.starter===starter).sort((a,b)=>candidates[a.i].length-candidates[b.i].length||a.i-b.i);
    for(const {i} of order)fill(i,new Set());
  }
  return slots;
}
export function projectSquad(s:GameState,horizon:PlanningHorizon):SquadProjection{
  const year=contractSeasonYear(s,s.userClubId)+horizon;
  const squad=Object.values(s.players).filter(p=>p.clubId===s.userClubId&&p.squad==='First team'&&!p.id.startsWith('nt-'));
  const departures:SquadProjection['departures']=[],available:Player[]=[];
  for(const p of squad){
    const reason=departure(p,year,horizon);
    if(reason)departures.push({playerId:p.id,position:recruitmentPosition(p.pos),reason});else available.push(p);
  }
  const slots=allocatePlanningSlots(slotsOf(s.formation),available);
  const lines=[...new Set(slots.map(slot=>slot.position))].map((position):PlanningLine=>{
    const group=slots.filter(slot=>slot.position===position),starters=group.filter(slot=>slot.starter).length;
    const startingCoverage=group.filter(slot=>slot.starter&&slot.playerId).length,coverage=group.filter(slot=>slot.playerId).length;
    return {position,starters,target:group.length,startingCoverage,coverage,secondary:group.filter(slot=>slot.playerId&&slot.secondary).length,
      priority:startingCoverage<starters?'urgent':coverage<group.length?'cover':'stable'};
  }).sort((a,b)=>({urgent:0,cover:1,stable:2}[a.priority]-{urgent:0,cover:1,stable:2}[b.priority])||a.coverage/a.target-b.coverage/b.target||a.position.localeCompare(b.position));
  return {year,horizon,slots,lines,departures:departures.sort((a,b)=>a.position.localeCompare(b.position)||a.playerId.localeCompare(b.playerId))};
}
/** Use the selected planning horizon's gaps as the analyst's meeting brief, not as an offer. */
export function projectionNeeds(projection:SquadProjection):SquadNeed[]{
  return projection.lines.map(line=>({position:line.position,starters:line.starters,target:line.target,depth:line.coverage,secure:line.coverage,
    departures:projection.departures.filter(p=>p.position===line.position).length,priority:line.priority}));
}

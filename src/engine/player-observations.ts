/** Individual scout assignments backed by settled competitive match ratings. */
import { dateOf } from './windows';
import { scoutSkill, type StaffMember } from './staff';
import {effectiveKnowledge,recordScoutingIntel} from './scouting-intel';
import type { Fixture, GameState } from './types';

export type ObservationCount=1|3|5;
export type ObservationStatus='active'|'completed'|'recalled'|'staff-left'|'unavailable';
export interface MatchObservation { key:string; fixtureId:string; date:string; opponentId:string; minutes:number; rating:number; goals:number; assists:number }
export interface PlayerObservation { id:string; playerId:string; scoutId:string; scoutName:string; started:string; target:ObservationCount; status:ObservationStatus; observations:MatchObservation[] }
export interface ObservationDesk { seq:number; active:PlayerObservation[]; archive:PlayerObservation[] }
export const observationDesk=(s:GameState):ObservationDesk=>s.playerObservations??{seq:0,active:[],archive:[]};
export function observationScout(s:GameState,id:string):StaffMember|undefined{
  return s.staff?.scout?.id===id?s.staff.scout:s.recruitmentScouts?.find(m=>m.id===id);
}
export function availableObservationScouts(s:GameState):StaffMember[]{
  const desk=observationDesk(s),busy=new Set(desk.active.map(a=>a.scoutId));
  return [s.staff?.scout,...(s.recruitmentScouts??[])].filter((m):m is StaffMember=>!!m&&!busy.has(m.id)&&!s.network?.assignments.some(a=>a.scoutId===m.id));
}
export function observationTargets(s:GameState){
  const ids=new Set([...s.shortlist,...s.scouting,...(s.network?.recs??[]).map(r=>r.playerId)]);
  return [...ids].map(id=>s.players[id]).filter(p=>!!p&&p.clubId!==s.userClubId&&!!s.clubs[p.clubId]?.league&&!p.id.startsWith('nt-'));
}
export function startObservation(s:GameState,playerId:string,scoutId:string,target:ObservationCount):string|null{
  if(![1,3,5].includes(target))return 'Choose a valid observation target.';
  if(!observationTargets(s).some(p=>p.id===playerId))return 'Choose a shortlisted or scouted player at a competitive club.';
  const desk=observationDesk(s);
  if(desk.active.some(a=>a.playerId===playerId))return 'This player already has an observation assignment.';
  if(desk.active.length>=5)return 'The observation queue is full.';
  const scout=availableObservationScouts(s).find(m=>m.id===scoutId);
  if(!scout)return 'This scout is not available for an observation assignment.';
  const state=s.playerObservations??={seq:0,active:[],archive:[]};
  state.active.push({id:'obs'+(++state.seq),playerId,scoutId,scoutName:scout.name,started:dateOf(s),target,status:'active',observations:[]});
  return null;
}
function close(s:GameState,id:string,status:Exclude<ObservationStatus,'active'>):PlayerObservation|undefined{
  const desk=s.playerObservations,job=desk?.active.find(a=>a.id===id);if(!desk||!job)return;
  job.status=status;desk.active=desk.active.filter(a=>a.id!==id);
  desk.archive=[job,...desk.archive].slice(0,40);return job;
}
export function recallObservation(s:GameState,id:string){return close(s,id,'recalled');}
export function endScoutObservations(s:GameState,scoutId:string){
  for(const job of [...observationDesk(s).active])if(job.scoutId===scoutId)close(s,job.id,'staff-left');
}
export function observationSummary(job:PlayerObservation){
  const matches=job.observations.length,minutes=job.observations.reduce((n,o)=>n+o.minutes,0);
  return {matches,minutes,averageRating:matches?Math.round(job.observations.reduce((n,o)=>n+o.rating,0)/matches*100)/100:undefined,
    goals:job.observations.reduce((n,o)=>n+o.goals,0),assists:job.observations.reduce((n,o)=>n+o.assists,0)};
}
/** Called once on settlement, never creates events for absent players or friendlies.
 * A match key is persisted; repeated settlement cannot increase knowledge or duplicate samples. */
export function recordFixtureObservations(s:GameState,f:Fixture):PlayerObservation[]{
  const desk=s.playerObservations;if(!desk?.active.length||!f.result||f.comp==='friendly')return [];
  const completed:PlayerObservation[]=[];
  const key=[f.date,f.id,f.homeId,f.awayId].join('|');
  for(const job of [...desk.active]){
    const p=s.players[job.playerId],scout=observationScout(s,job.scoutId);
    if(!scout){close(s,job.id,'staff-left');continue;}
    if(!p||p.clubId===s.userClubId||!s.clubs[p.clubId]?.league){close(s,job.id,'unavailable');continue;}
    if(f.date<job.started||job.observations.some(o=>o.key===key)||desk.archive.some(a=>a.playerId===job.playerId&&a.observations.some(o=>o.key===key)))continue;
    const home=f.homeId===p.clubId,away=f.awayId===p.clubId;if(!home&&!away)continue;
    const rating=(home?f.result.ratings.home:f.result.ratings.away).find(r=>r.playerId===p.id);
    if(!rating||!Number.isFinite(rating.rating)||rating.minutes<=0)continue;
    job.observations.push({key,fixtureId:f.id,date:f.date,opponentId:home?f.awayId:f.homeId,minutes:rating.minutes,rating:rating.rating,goals:rating.goals,assists:rating.assists});
    const gain=5+Math.floor(scoutSkill(scout,'observation')/2);
    recordScoutingIntel(s,p,Math.min(100,effectiveKnowledge(s,p,f.date)+gain),'observation',f.date);
    if(job.observations.length>=job.target){const report=close(s,job.id,'completed');if(report)completed.push(report);}
  }
  return completed;
}

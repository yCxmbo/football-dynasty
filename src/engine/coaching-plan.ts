/** Optional first-team coaching responsibilities, with role suitability and bounded workload effects. */
import type {GameState} from './types';
import type {StaffMember,StaffRole} from './staff';
import {staffStudying} from './staff-development';

export type CoachingArea='attack'|'defence'|'midfield'|'goalkeeping'|'fitness'|'preparation';
export interface CoachingPlan { clubId:string; assignments:Partial<Record<CoachingArea,string>> }
export const COACHING_AREAS:ReadonlyArray<{id:CoachingArea;label:string}>=[
  {id:'attack',label:'Attacking development'},{id:'defence',label:'Defensive development'},{id:'midfield',label:'Midfield development'},
  {id:'goalkeeping',label:'Goalkeeper development'},{id:'fitness',label:'Fitness supervision'},{id:'preparation',label:'Opposition preparation'},
];
const CAPACITY:Partial<Record<StaffRole,number>>={coach:2,assistant:2,fitness:1,attackingCoach:1,defensiveCoach:1,goalkeepingCoach:1,performanceAnalyst:1,sportsScientist:1};
const FIT:Record<CoachingArea,Partial<Record<StaffRole,number>>>={
  attack:{attackingCoach:1,coach:.85,assistant:.75,defensiveCoach:.55},
  defence:{defensiveCoach:1,coach:.85,assistant:.75,attackingCoach:.55},
  midfield:{coach:1,assistant:.85,attackingCoach:.75,defensiveCoach:.75},
  goalkeeping:{goalkeepingCoach:1,coach:.55,assistant:.45},
  fitness:{fitness:1,sportsScientist:.85,coach:.5,assistant:.5},
  preparation:{performanceAnalyst:1,assistant:.85,coach:.75,defensiveCoach:.75,attackingCoach:.75},
};
export const coachingPlanOf=(s:GameState)=>s.coachingPlan?.clubId===s.userClubId?s.coachingPlan:undefined;
export function eligibleCoaches(s:GameState,area:CoachingArea):StaffMember[]{
  return Object.values(s.staff??{}).filter((m):m is StaffMember=>!!m&&!!FIT[area]?.[m.role]);
}
export function coachingWorkload(s:GameState,assignments=coachingPlanOf(s)?.assignments??{}){
  const members=Object.values(s.staff??{}).filter((m):m is StaffMember=>!!m&&!!CAPACITY[m.role]);
  return members.map(member=>{
    const areas=COACHING_AREAS.map(a=>a.id).filter(a=>assignments[a]===member.id);
    const load=areas.length,capacity=CAPACITY[member.role]!,utilization=Math.max(1,load/capacity);
    return {member,areas,load,capacity,efficiency:Math.max(.4,1/utilization)*(staffStudying(s,member.id) ? 0.85 : 1)};
  });
}
export function coachingAreaQuality(s:GameState,area:CoachingArea):number{
  const plan=coachingPlanOf(s);if(!plan)return 0;
  const memberId=plan.assignments[area],work=coachingWorkload(s,plan.assignments).find(w=>w.member.id===memberId);
  if(!work)return 0;
  const suitability=FIT[area]?.[work.member.role]??0;
  return Math.max(0,Math.min(20,work.member.rating*suitability*work.efficiency));
}
/** A deterministic, workload-aware recommendation, never changes payroll or staff contracts. */
export function suggestedCoachingPlan(s:GameState):CoachingPlan{
  const assignments:CoachingPlan['assignments']={};
  // Assign scarce specialist categories before general development.
  for(const area of ['goalkeeping','fitness','preparation','attack','defence','midfield'] as const){
    const members=eligibleCoaches(s,area),work=coachingWorkload(s,assignments);
    const score=(m:StaffMember)=>{const w=work.find(w=>w.member.id===m.id)!;return m.rating*(FIT[area][m.role]??0)*Math.max(.4,Math.min(1,w.capacity/(w.load+1)))*(staffStudying(s,m.id) ? 0.85 : 1);};
    const best=members.sort((a,b)=>score(b)-score(a)||a.id.localeCompare(b.id))[0];
    if(best)assignments[area]=best.id;
  }
  return {clubId:s.userClubId,assignments};
}
export function useSuggestedCoachingPlan(s:GameState){s.coachingPlan=suggestedCoachingPlan(s);}
export function disableCoachingPlan(s:GameState){delete s.coachingPlan;}
export function setCoachingAssignment(s:GameState,area:CoachingArea,memberId:string):string|null{
  const plan=coachingPlanOf(s);
  if(!plan||!COACHING_AREAS.some(a=>a.id===area))return 'Enable the coaching plan first.';
  if(memberId&&!eligibleCoaches(s,area).some(m=>m.id===memberId))return 'Choose an eligible employed coach.';
  if(memberId)plan.assignments[area]=memberId;else delete plan.assignments[area];
  return null;
}
export const coachingDevelopmentFactor=(s:GameState,area:'attack'|'defence'|'midfield'|'goalkeeping')=>1+coachingAreaQuality(s,area)*.005;
export const coachingFitnessFactor=(s:GameState)=>1-coachingAreaQuality(s,'fitness')*.0025;
export const coachingRehearsalFactor=(s:GameState)=>1+coachingAreaQuality(s,'preparation')*.01;

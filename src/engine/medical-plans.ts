/** In-game, manager-controlled workload restrictions. They never shorten injury deadlines or block selection. */
import type {GameState,Player} from './types';
import {otherCtx} from './humans';
import {dateOf} from './windows';
export type MedicalPlanKind='rest'|'return';
export interface MedicalPlanEntry {playerId:string;name:string;kind:MedicalPlanKind;started:string;until?:string;clearedOn?:string}
export interface MedicalPlanDesk {clubId:string;active:MedicalPlanEntry[];history:{name:string;kind:MedicalPlanKind;date:string;status:'completed'|'cancelled'|'left'}[]}
const DAY=86400000;
const addDays=(date:string,n:number)=>new Date(Date.parse(date)+n*DAY).toISOString().slice(0,10);
export function medicalPlansOf(s:GameState,clubId=s.userClubId){
 const d=clubId===s.userClubId?s.medicalPlans:otherCtx(s,clubId)?.medicalPlans;
 return d?.clubId===clubId?d:undefined;
}
export function medicalPlanFor(s:GameState,p:Player){return medicalPlansOf(s,p.clubId)?.active.find(a=>a.playerId===p.id);}
export function medicalTrainingFactor(s:GameState,p:Player,date=dateOf(s)):number{
 const plan=medicalPlanFor(s,p);if(!plan||date<plan.started)return 1;
 if(plan.kind==='rest')return plan.until&&date<plan.until?0.5:1;
 if(p.injuredFor>0)return 0.65;
 return !plan.until||date<plan.until?0.65:1;
}
export function startMedicalPlan(s:GameState,id:string,kind:MedicalPlanKind):string|null{
 const p=s.players[id];if(!p||p.clubId!==s.userClubId||p.squad!=='First team')return 'Choose a first-team player at your club.';
 if(!['rest','return'].includes(kind)||kind==='return'&&p.injuredFor<=0||kind==='rest'&&p.injuredFor>0)return 'Choose a suitable medical workload plan.';
 const current=medicalPlansOf(s);if(current?.active.some(a=>a.playerId===id))return 'This player already has a medical plan.';
 if((current?.active.length??0)>=12)return 'The medical plan list is full.';
 const date=dateOf(s),d:MedicalPlanDesk=current??(s.medicalPlans={clubId:s.userClubId,active:[],history:[]});
 d.active.push({playerId:id,name:p.name,kind,started:date,...(kind==='rest'?{until:addDays(date,7)}:{})});
 return null;
}
function finish(d:MedicalPlanDesk,a:MedicalPlanEntry,date:string,status:MedicalPlanDesk['history'][number]['status']){
 d.active=d.active.filter(x=>x.playerId!==a.playerId);d.history=[{name:a.name,kind:a.kind,date,status},...d.history].slice(0,24);
}
export function cancelMedicalPlan(s:GameState,id:string){const d=medicalPlansOf(s),a=d?.active.find(x=>x.playerId===id);if(d&&a)finish(d,a,dateOf(s),'cancelled');}
export function progressMedicalPlans(s:GameState,date=dateOf(s)){
 const d=medicalPlansOf(s),completed:MedicalPlanEntry[]=[];if(!d)return completed;
 for(const a of [...d.active]){
  const p=s.players[a.playerId];if(!p||p.clubId!==s.userClubId||p.squad!=='First team'){finish(d,a,date,'left');continue;}
  if(a.kind==='return'){
   if(p.injuredFor>0){delete a.clearedOn;delete a.until;continue;}
   if(!a.clearedOn){a.clearedOn=date;a.until=addDays(date,7);}
  }
  if(a.until&&date>=a.until){finish(d,a,date,'completed');completed.push(a);}
 }
 return completed;
}

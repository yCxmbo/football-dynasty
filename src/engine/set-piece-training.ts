import type { GameState, Player, MatchResult } from './types';
import { DEFAULT_ROUTINES, ROUTINE_KINDS, activeRoutineKeys, learnRoutineKey } from './routines';
import { trainingLearningFactor } from './training-load';
export function setPieceTrainingWeek(s:GameState,squad:Player[]) {
  const count=Object.values(s.training.week).flat().filter(x=>x==='setpieces').length;
  if(!count)return;
  const fit=squad.filter(p=>p.clubId===s.userClubId&&p.squad==='First team'&&!p.injuredFor);
  if(!fit.length)return;
  const r=s.routines??={...DEFAULT_ROUTINES};
  const readiness=fit.reduce((n,p)=>n+(0.5+Math.max(0,Math.min(100,p.condition??100))/200)*trainingLearningFactor(s.training,p),0)/fit.length;
  const gain=Math.min(6,count*2)*({low:.8,normal:1,high:1.2}[s.training.intensity])*readiness;
  const focus=s.training.setPieceFocus??'balanced';
  for(const kind of ROUTINE_KINDS){
    if(kind==='throwIn'&&(!r.throwIn||r.throwIn==='mixed'))continue;
    const phase=kind.endsWith('Defence')?'defence':'attack';
    const keys=activeRoutineKeys(r,kind);
    for(const key of keys)learnRoutineKey(r,s.userClubId,key,gain*(focus==='balanced'?.6:focus===phase?1:.25)/keys.length);
  }
}
export function learnMatchRoutines(s:GameState,result:MatchResult,side:0|1) {
  const usage=result.analysis?.routineUsage?.[side];
  if(!usage)return;
  const r=s.routines??={...DEFAULT_ROUTINES};
  for(const [key,count] of Object.entries(usage))if(Number.isFinite(count)&&count>0)learnRoutineKey(r,s.userClubId,key,Math.min(4,count*.5));
}

import {staffRating} from './staff';
import {historicalMatches} from './opposition-history';
import type {Fixture,GameState} from './types';
export interface ScoutingConfidence {lineup:number;attributes:number;tactics:number;matches:number;formationRecords:number;instructionRecords:number;knowledge:number;assistant:number;scout:number}
const bounded=(n:number)=>Math.round(Math.max(0,Math.min(95,n)));
export function confidenceFromEvidence(e:{assistant:number;scout:number;knowledge:number;matches:number;formationRecords:number;instructionRecords:number;starters:number}):ScoutingConfidence{
  const a=Math.max(1,Math.min(20,e.assistant)),s=Math.max(1,Math.min(20,e.scout)),k=Math.max(0,Math.min(100,e.knowledge));
  const count=Math.min(10,Math.max(0,e.matches)),formations=Math.min(count,Math.max(0,e.formationRecords)),instructions=Math.min(count,Math.max(0,e.instructionRecords));
  const coverage=Math.min(1,Math.max(0,e.starters/11));
  return {lineup:bounded((30+a*1.5+count*1.2+formations*1.5)*coverage),attributes:bounded((25+s*1.5+k*.4)*coverage),tactics:bounded(20+a*1.5+count*.5+instructions*3),matches:e.matches,formationRecords:e.formationRecords,instructionRecords:e.instructionRecords,knowledge:Math.round(k),assistant:a,scout:s};
}
export function oppositionConfidence(g:GameState,f:Fixture,oppId:string,ids:string[]):ScoutingConfidence{
  const rows=historicalMatches(g.fixtures,oppId,f).slice(0,10);
  const knowledge=ids.length?ids.reduce((n,id)=>n+Math.max(0,Math.min(100,g.knowledge?.[id]??0)),0)/ids.length:0;
  return confidenceFromEvidence({assistant:staffRating(g,'assistant'),scout:staffRating(g,'scout'),knowledge,matches:rows.length,formationRecords:rows.filter(r=>r.formation).length,instructionRecords:rows.filter(r=>r.press&&r.passing&&r.mentality).length,starters:ids.length});
}
export function estimateRange(score:number|null,confidence:number):string{
  if(score===null)return '—';
  const margin=0.5+(100-Math.max(0,Math.min(100,confidence)))*.045;
  return Math.max(1,Math.floor(score-margin))+'–'+Math.min(20,Math.ceil(score+margin));
}
export function confidenceLabel(n:number):string{return n>=75?'High':n>=50?'Moderate':'Limited';}

import type {Fixture} from './types';
import type {Formation} from './match';
import type {AutomationMinuteOutcome,AutomationPeriod} from './tactical-automation';

export interface TacticalShape {base:Formation;attack:Formation;defence:Formation}
export interface TacticalPeriod extends TacticalShape,AutomationMinuteOutcome {from:number;to:number}
type Outcome=AutomationMinuteOutcome;
export function recordTacticalPeriod(periods:TacticalPeriod[],shape:TacticalShape,from:number,to:number,outcome:Outcome){
  if(to<from)return;
  const last=periods[periods.length-1];
  if(last&&last.to===from-1&&last.base===shape.base&&last.attack===shape.attack&&last.defence===shape.defence){
    last.to=to;
    last.goalsFor+=outcome.goalsFor;last.goalsAgainst+=outcome.goalsAgainst;
    last.xgFor+=outcome.xgFor;last.xgAgainst+=outcome.xgAgainst;
  }else periods.push({...shape,from,to,...outcome});
}

interface Sample extends Outcome {minutes:number;matches:number}
export interface ShapeSample extends Sample {key:string;shape:TacticalShape}
export interface ResponseSample extends Sample {key:string;response:Pick<AutomationPeriod,'action'|'change'|'phases'>}
const empty=():Sample=>({minutes:0,matches:0,goalsFor:0,goalsAgainst:0,xgFor:0,xgAgainst:0});
function add(row:Sample,p:Outcome&{from:number;to:number}){
  row.minutes+=p.to-p.from+1;row.goalsFor+=p.goalsFor;row.goalsAgainst+=p.goalsAgainst;row.xgFor+=p.xgFor;row.xgAgainst+=p.xgAgainst;
}
const sortRows=<T extends Sample&{key:string}>(rows:Map<string,T>)=>[...rows.values()].sort((a,b)=>b.minutes-a.minutes||a.key.localeCompare(b.key));
/** Rule indices are local to a tactic: group by the actual response, not the index. */
function responseKey(p:ResponseSample['response']){
  const phases=(['base','attack','defence'] as const).flatMap(phase=>{
    const v=p.phases?.[phase];return v?[[phase,v.formation,[...(v.roles??[])].sort((a,b)=>a.slot-b.slot).map(r=>[r.slot,r.role,r.duty])]]:[];
  });
  return JSON.stringify([p.action,Object.entries(p.change).sort(([a],[b])=>a.localeCompare(b)),phases]);
}
export function per90(total:number,minutes:number){return minutes>0?total*90/minutes:null;}
/** Current retained competitive fixtures; no inference from full-time snapshots or untracked matches. */
export function tacticalPerformance(fixtures:readonly Fixture[],clubId:string,limit=0){
  const played=fixtures.filter(f=>f.result&&f.comp!=='friendly'&&(f.homeId===clubId||f.awayId===clubId))
    .sort((a,b)=>b.date.localeCompare(a.date)||b.matchday-a.matchday||b.id.localeCompare(a.id)).slice(0,limit>0?limit:undefined);
  const shapes=new Map<string,ShapeSample>(),responses=new Map<string,ResponseSample>();
  let trackedMatches=0,trackedMinutes=0,ruleMatches=0;
  for(const f of played){
    const si=f.homeId===clubId?0:1,analysis=f.result?.analysis;
    const shapeKeys=new Set<string>(),responseKeys=new Set<string>();
    for(const p of analysis?.tacticalPeriods?.[si]??[]){
      if(p.to<p.from)continue;
      const shape={base:p.base,attack:p.attack,defence:p.defence},key=JSON.stringify([p.base,p.attack,p.defence]);
      const row=shapes.get(key)??{key,shape,...empty()};add(row,p);shapes.set(key,row);shapeKeys.add(key);
      trackedMinutes+=p.to-p.from+1;
    }
    for(const p of analysis?.automationPeriods?.[si]??[]){
      if(p.to<p.from)continue;
      const response={action:p.action,change:p.change,phases:p.phases},key=responseKey(response);
      const row=responses.get(key)??{key,response,...empty()};add(row,p);responses.set(key,row);responseKeys.add(key);
    }
    if(shapeKeys.size)trackedMatches++;
    if(responseKeys.size)ruleMatches++;
    for(const key of shapeKeys)shapes.get(key)!.matches++;
    for(const key of responseKeys)responses.get(key)!.matches++;
  }
  return {played:played.length,trackedMatches,trackedMinutes,ruleMatches,shapes:sortRows(shapes),responses:sortRows(responses)};
}

import type { Instructions } from './instructions';
import { POS_GROUP } from './ratings';
export interface PressingPlan { trap:'none'|'central'|'wide'; distribution:'normal'|'force-long'; targets:string[] }
export const DEFAULT_PRESSING_PLAN:PressingPlan={trap:'none',distribution:'normal',targets:[]};
export interface PressTarget {id:string;slot:string;attrs:Record<string,number>;condition:number}
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
export function pressingPlanEffects(plan:PressingPlan|undefined,own:Partial<Instructions>|undefined,opp:Partial<Instructions>|undefined,capacity:number,players:PressTarget[]){
  const neutral={mid:1,def:1,pass:0,fatigue:1};
  if(!plan||!players.length)return neutral;
  const ids=new Set(plan.targets.slice(0,2));
  const target=players.filter(p=>ids.has(p.id));
  const zone=players.filter(p=>(plan.trap==='central'?['CB','DM','CM','AM']:plan.trap==='wide'?['FB','W']:[]).includes(POS_GROUP[p.slot]));
  const weakness=(p:PressTarget)=>clamp((21-(['First Touch','Passing','Composure','Decisions'].reduce((n,k)=>n+(p.attrs[k]??10),0)/4)) /20+(100-p.condition)*.002,.1,1);
  const avg=(ps:PressTarget[])=>ps.length?ps.reduce((n,p)=>n+weakness(p),0)/ps.length:0;
  const effort=(own?.press==='high'?1:own?.press==='low'?.35:.7)*clamp(capacity,.4,1.25);
  const match=opp?.passing==='direct'?.45:1;
  const distribution=plan.distribution==='force-long'&&opp?.passing!=='direct'?.008:0;
  const pressure=clamp((avg(zone)*.018+avg(target)*.016+distribution)*effort*match,0,.045);
  const active=Number(zone.length>0)+Number(target.length>0)+Number(distribution>0);
  const risk=active&&own?.line==='high'&&(opp?.onWin==='counter'||opp?.tempo==='fast')?Math.min(.025,.009*active*(1.5-clamp(capacity,.4,1.25))):0;
  return {mid:1-pressure,def:1-risk,pass:pressure===0?0:-pressure*65,fatigue:1+active*.025*effort};
}

import type { Instructions } from './instructions';
import { POS_GROUP } from './ratings';
export interface PressingPolicy { trap:'none'|'central'|'wide'|'left'|'right'; distribution:'normal'|'force-long'; trigger?:'none'|'poor-control'|'short-build-up'|'fatigued'; commitment?:'balanced'|'controlled'|'aggressive' }
export interface PressingPlan extends PressingPolicy { targets:string[] }
export const DEFAULT_PRESSING_POLICY:Required<PressingPolicy>={trap:'none',distribution:'normal',trigger:'none',commitment:'balanced'};
export function normalizePressingPolicy(p?:Partial<PressingPolicy>):Required<PressingPolicy>{
  const {trap,distribution,trigger,commitment}=p??{};
  return {
    trap:trap&&['none','central','wide','left','right'].includes(trap)?trap:'none',
    distribution:distribution==='force-long'?'force-long':'normal',
    trigger:trigger&&['none','poor-control','short-build-up','fatigued'].includes(trigger)?trigger:'none',
    commitment:commitment==='controlled'||commitment==='aggressive'?commitment:'balanced',
  };
}
/** A fixture override wins in full, including an explicitly neutral plan. Player IDs are never
 * persisted in the reusable tactic. */
export function resolvePressingPlan(saved?:PressingPolicy,fixture?:PressingPlan):PressingPlan|undefined{
  if(!saved&&!fixture)return;
  return {...normalizePressingPolicy(fixture??saved),targets:[...new Set((fixture?.targets??[]).filter(id=>typeof id==='string'))].slice(0,2)};
}
export const DEFAULT_PRESSING_PLAN:PressingPlan={trap:'none',distribution:'normal',targets:[]};
export interface PressTarget {id:string;slot:string;attrs:Record<string,number>;condition:number}
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
export function pressingPlanEffects(plan:PressingPlan|undefined,own:Partial<Instructions>|undefined,opp:Partial<Instructions>|undefined,capacity:number,players:PressTarget[]){
  const neutral={mid:1,def:1,pass:0,fatigue:1};
  if(!plan||!players.length)return neutral;
  const policy=normalizePressingPolicy(plan);
  const ids=new Set((plan.targets??[]).slice(0,2));
  const target=players.filter(p=>ids.has(p.id));
  const zone=players.filter(p=>policy.trap==='left'?['LB','LWB','LM','LW'].includes(p.slot):policy.trap==='right'?['RB','RWB','RM','RW'].includes(p.slot):(policy.trap==='central'?['CB','DM','CM','AM']:policy.trap==='wide'?['FB','W']:[]).includes(POS_GROUP[p.slot]));
  const weakness=(p:PressTarget)=>clamp((21-(['First Touch','Passing','Composure','Decisions'].reduce((n,k)=>n+(p.attrs[k]??10),0)/4)) /20+(100-p.condition)*.002,.1,1);
  const avg=(ps:PressTarget[])=>ps.length?ps.reduce((n,p)=>n+weakness(p),0)/ps.length:0;
  // These are match-state proxies, not invented ball-event counts. A future spatial engine can
  // evaluate the same policy at the actual pass or touch instead.
  const control=(p:PressTarget)=>((p.attrs['First Touch']??10)+(p.attrs.Composure??10))/2;
  const trigger=policy.trigger==='poor-control'?avg(players.filter(p=>control(p)<=10))*.012:
    policy.trigger==='short-build-up'&&opp?.passing==='short'?avg(players.filter(p=>['GK','CB','FB','DM'].includes(POS_GROUP[p.slot])))*.012:
    policy.trigger==='fatigued'?avg(players.filter(p=>p.condition<75))*.012:0;
  const commitment=policy.commitment==='aggressive'?1.2:policy.commitment==='controlled'?.8:1;
  const effort=(own?.press==='high'?1:own?.press==='low'?.35:.7)*clamp(capacity,.4,1.25)*commitment;
  const match=opp?.passing==='direct'?.45:1;
  const distribution=policy.distribution==='force-long'&&opp?.passing!=='direct'?.008:0;
  const pressure=clamp((avg(zone)*.018+avg(target)*.016+distribution+trigger)*effort*match,0,.045);
  const active=Number(zone.length>0)+Number(target.length>0)+Number(distribution>0)+Number(trigger>0);
  const risk=active&&own?.line==='high'&&(opp?.onWin==='counter'||opp?.tempo==='fast')?Math.min(.025,.009*active*(1.5-clamp(capacity,.4,1.25))*commitment):0;
  return {mid:1-pressure,def:1-risk,pass:pressure===0?0:-pressure*65,fatigue:1+active*.025*effort*(policy.commitment==='aggressive'?1.15:1)};
}

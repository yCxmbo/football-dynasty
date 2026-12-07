import { POS_GROUP } from './ratings';
import type { Player } from './types';
export const THREAT_DIMENSIONS=[
  {id:'finishing',label:'Finishing',groups:['ST','W','AM'],keys:['Finishing','Composure','Off the Ball'],advice:'Deny shooting space and track runs into the box.'},
  {id:'creation',label:'Chance creation',groups:['DM','CM','AM','W','FB','ST'],keys:['Vision','Passing','Technique','Decisions'],advice:'Close passing lanes and limit time to pick a pass.'},
  {id:'pace',label:'Running threat',groups:['W','ST','AM','FB'],keys:['Pace','Acceleration','Off the Ball','Dribbling'],advice:'Avoid leaving space behind the defensive line.'},
  {id:'aerial',label:'Aerial threat',groups:['CB','ST','DM','CM'],keys:['Heading','Jumping Reach','Strength'],advice:'Assign a strong aerial marker at set pieces.'},
  {id:'delivery',label:'Set-piece threat',groups:['CB','FB','DM','CM','AM','W','ST'],keys:['Corners','Free Kicks'],advice:'Avoid unnecessary fouls in dangerous areas.'},
] as const;
export type ThreatId=typeof THREAT_DIMENSIONS[number]['id'];
type ThreatPlayer=Pick<Player,'id'|'name'|'attributes'|'condition'|'current'|'injuredFor'|'suspendedFor'>;
export interface PlayerThreat {id:string;name:string;slot:string;condition:number;goals:number;assists:number;apps:number;threats:{id:ThreatId;label:string;score:number;advice:string}[];pressResistance:number;defensiveReliability:number|null;recommendation:string;markCandidate:boolean;pressCandidate:boolean}
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
const avg=(p:ThreatPlayer,keys:readonly string[])=>keys.reduce((n,k)=>n+clamp(p.attributes[k]??10,1,20),0)/keys.length;
export function playerThreats(xi:{slot:string;p:ThreatPlayer}[]):PlayerThreat[]{
  return xi.filter(({p})=>!p.injuredFor&&!p.suspendedFor).map(({slot,p})=>{
    const group=POS_GROUP[slot],condition=clamp(p.condition??100,0,100);
    const threats=THREAT_DIMENSIONS.filter(d=>(d.groups as readonly string[]).includes(group)).map(d=>{
      const raw=avg(p,d.keys);
      const score=clamp(raw*(d.id==='pace'?.7+.3*condition/100:1),1,20);
      return {id:d.id,label:d.label,score,advice:d.advice};
    }).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
    const pressResistance=avg(p,['First Touch','Composure','Passing','Decisions']);
    const defensiveReliability=['CB','FB','DM'].includes(group)?avg(p,['Positioning','Marking','Tackling','Concentration']):null;
    const attackGroup=['ST','W','AM','CM'].includes(group);
    const markCandidate=attackGroup&&threats.some(t=>['finishing','creation','pace'].includes(t.id)&&t.score>=14);
    const pressCandidate=['GK','CB','FB','DM','CM'].includes(group)&&pressResistance<=11;
    const recommendation=pressCandidate?'Consider closing down this player when your pressing shape allows.':defensiveReliability!==null&&defensiveReliability<=11?'Test this defender with movement and quick combinations.':threats[0]?.score>=14?threats[0].advice:'Monitor within the normal defensive shape.';
    return {id:p.id,name:p.name,slot,condition,goals:p.current.goals,assists:p.current.assists,apps:p.current.apps,threats,pressResistance,defensiveReliability,recommendation,markCandidate,pressCandidate};
  });
}
export function rankedThreats(profiles:PlayerThreat[],id:ThreatId){
  return profiles.flatMap(p=>{const t=p.threats.find(t=>t.id===id);return t?[{player:p,score:t.score}]:[];}).sort((a,b)=>b.score-a.score||a.player.id.localeCompare(b.player.id));
}

import { POS_GROUP } from './ratings';
import type { Instructions } from './instructions';
export type CapabilityPlayer={slot:string;p:{attributes:Record<string,number>;condition?:number}};
export const CAPABILITIES=[
  {id:'aerial',label:'Aerial ability',groups:['CB','ST'],keys:['Heading','Jumping Reach','Strength']},
  {id:'defensive',label:'Defensive organization',groups:['CB','FB','DM'],keys:['Marking','Positioning','Anticipation','Tackling']},
  {id:'resistance',label:'Press resistance',groups:['CB','FB','DM','CM','AM'],keys:['First Touch','Passing','Composure','Decisions']},
  {id:'control',label:'Midfield control',groups:['DM','CM','AM'],keys:['Passing','Vision','Technique','Decisions']},
  {id:'transition',label:'Counterattacking threat',groups:['AM','W','ST'],keys:['Pace','Acceleration','Off the Ball','Finishing']},
  {id:'width',label:'Wide attacking ability',groups:['FB','W'],keys:['Crossing','Dribbling','Pace']},
  {id:'endurance',label:'Physical endurance',groups:['CB','FB','DM','CM','AM','W','ST'],keys:['Stamina','Natural Fitness','Work Rate']},
  {id:'delivery',label:'Set-piece delivery',groups:['CB','FB','DM','CM','AM','W','ST'],keys:['Corners','Free Kicks']},
] as const;
export type CapabilityId=typeof CAPABILITIES[number]['id'];
export interface CapabilityComparison {id:CapabilityId;label:string;ours:number|null;theirs:number|null;edge:number|null;ourSample:number;theirSample:number}
const clamp=(v:number)=>Math.max(1,Math.min(20,v));
function score(players:CapabilityPlayer[],c:typeof CAPABILITIES[number]){
  const eligible=players.filter(x=>(c.groups as readonly string[]).includes(POS_GROUP[x.slot]));
  if(!eligible.length)return {value:null,count:0};
  const values=eligible.map(({p})=>{
    const a=c.keys.reduce((n,k)=>n+clamp(p.attributes[k]??10),0)/c.keys.length;
    const condition=Math.max(0,Math.min(100,p.condition??100));
    return clamp(c.id==='endurance'||c.id==='transition'?a*(.7+.3*condition/100):a);
  }).sort((a,b)=>b-a);
  const selected=c.id==='delivery'?values.slice(0,2):values;
  return {value:selected.reduce((n,v)=>n+v,0)/selected.length,count:selected.length};
}
export function compareCapabilities(ours:CapabilityPlayer[],theirs:CapabilityPlayer[]):CapabilityComparison[]{
  return CAPABILITIES.map(c=>{
    const a=score(ours,c),b=score(theirs,c);
    return {id:c.id,label:c.label,ours:a.value,theirs:b.value,edge:a.value===null||b.value===null?null:a.value-b.value,ourSample:a.count,theirSample:b.count};
  });
}
export function tacticalExposure(i:Partial<Instructions>|undefined):string[]{
  if(!i)return [];
  const notes:string[]=[];
  if(i.line==='high')notes.push('A high defensive line may leave space for fast runners behind it.');
  if(i.press==='high'&&i.onLoss==='counterpress')notes.push('Aggressive pressing can become less effective as players tire.');
  if(i.width==='narrow'||i.defWidth==='narrow')notes.push('A narrow setup may offer opportunities on the flanks.');
  if(i.block==='low')notes.push('A deep block can concede territory but is difficult to penetrate centrally.');
  if(i.onWin==='counter')notes.push('Their counterattacking approach threatens space left by advancing players.');
  if(i.approach==='flanks')notes.push('Their flank-focused attack increases the importance of wide defensive coverage.');
  return notes;
}

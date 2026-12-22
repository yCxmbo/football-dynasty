import { layoutOf, shapeMap, slotsOf } from './match';
import { phaseFormation, type PhaseRoleSource, type RolePhase } from './phase-roles';
import type { Instructions } from './instructions';

export interface RoutePlayer {attrs:Record<string,number>;condition?:number}
export interface RouteOutlet extends RoutePlayer {slot:string;x:number;y:number}
export function routeOutlets(s:PhaseRoleSource,phase:RolePhase,xi:readonly (RoutePlayer|null|undefined)[]):RouteOutlet[]{
  const f=phaseFormation(s,phase),map=shapeMap(s.formation,f),layout=layoutOf(f),slots=slotsOf(f);
  return map.flatMap((j,i)=>{const p=xi[i];return p?[{...p,slot:slots[j],x:layout[j][0],y:layout[j][1]}]:[];});
}
const neutral={mid:1,atk:1,def:1,pass:0,oppMid:1};
const central=(p:RouteOutlet)=>p.x>=100/3&&p.x<=200/3;
const deep=(p:RouteOutlet)=>p.slot!=='GK'&&p.y>=43&&p.y<=83;
const advanced=(p:RouteOutlet)=>p.slot!=='GK'&&p.y<=42;
const bound=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const quality=(list:RouteOutlet[],attrs:string[])=>list.length?list.reduce((sum,p)=>sum+attrs.reduce((n,k)=>n+bound(p.attrs[k]??10,1,20),0)/attrs.length*(.8+.2*bound(p.condition??100,0,100)/100),0)/list.length:0;
export const hasAdvancedRoutes=(i?:Partial<Instructions>)=>!!(i&&(['central','wide','direct'].includes(i.buildUpRoute??'')||['centre-backs','wide-defenders','forward'].includes(i.distributionTarget??'')||['central','wide'].includes(i.counterRoute??'')||['compact','layered'].includes(i.blockStructure??'')));
export function routeReadiness(i:Partial<Instructions>|undefined,attack:RouteOutlet[],defence:RouteOutlet[]){
  const a=attack.filter(deep),f=attack.filter(advanced);
  const build=i?.buildUpRoute==='central'?a.filter(central):i?.buildUpRoute==='wide'?a.filter(p=>!central(p)):i?.buildUpRoute==='direct'?f:[];
  const distribution=i?.distributionTarget==='centre-backs'?attack.filter(p=>p.slot==='CB'):i?.distributionTarget==='wide-defenders'?attack.filter(p=>['LB','RB','LWB','RWB'].includes(p.slot)):i?.distributionTarget==='forward'?f:[];
  const counter=i?.counterRoute==='central'?f.filter(central):i?.counterRoute==='wide'?f.filter(p=>!central(p)):[];
  const cover=i?.blockStructure==='compact'?defence.filter(p=>p.slot!=='GK'&&p.y>=55&&central(p)):i?.blockStructure==='layered'?defence.filter(p=>['DM','CM'].includes(p.slot)&&p.y>=42&&p.y<=68):[];
  return {build,distribution,counter,cover,keeper:attack.find(p=>p.slot==='GK'),deeper: defence.filter(p=>p.slot!=='GK'&&p.y>=65).length};
}
/** Aggregate match-proxy effects, not tracked passes or actual spatial sequences.
 * Empty or tired outlets reduce the value of committed routes. Old instructions are exactly neutral. */
export function advancedRouteEffects(i:Partial<Instructions>|undefined,o:Partial<Instructions>|undefined,attack:RouteOutlet[],defence:RouteOutlet[],oppPressure=1){
  if(!hasAdvancedRoutes(i))return {...neutral};
  const e={...neutral},r=routeReadiness(i,attack,defence);
  const high=o?.press==='high'||o?.block==='high';
  const press=high?bound(oppPressure,.65,1.35):.35;
  if(i?.buildUpRoute==='central'||i?.buildUpRoute==='wide'){
    const q=quality(r.build,['Passing','First Touch','Composure','Decisions']);
    const support=Math.min(1,r.build.length/2);
    const security=(q-10)*.0017*support-(1-support)*.014;
    e.mid*=1+security-(i.buildUpRoute==='central'?.008:.005)*press*(1-bound((q-8)/10,0,1));
    e.pass+=security*50;
    if(i.buildUpRoute==='wide'){e.mid*=.996;e.atk*=1+(o?.defWidth==='narrow'?.01:.003)*support;}
    if(i.passing==='direct')e.mid*=.994;
  }else if(i?.buildUpRoute==='direct'){
    const q=quality(r.build,['First Touch','Strength','Heading','Off the Ball']);
    e.mid*=.99;e.pass-=.5;
    e.atk*=1+(r.build.length?bound((q-10)*.0015+press*.009,-.012,.018):-.014);
  }
  if(i?.distributionTarget&&i.distributionTarget!=='mixed'){
    const long=i.distributionTarget==='forward';
    const q=quality(r.distribution,long?['Heading','Strength','First Touch']:['First Touch','Composure','Passing']);
    const keeper=r.keeper?quality([r.keeper],long?['Kicking','Decisions']:['Passing','Composure']):0;
    const security=r.keeper&&r.distribution.length?bound(((q+keeper)/2-10)*.0016-(long?0:.005*press),-.013,.013):-.014;
    e.mid*=1+security;e.pass+=security*35;
    if(long&&r.keeper&&r.distribution.length&&i.distribution!=='short'){e.mid*=.996;e.atk*=1+.006*press;}
    if((long&&i.distribution==='short')||(!long&&i.distribution==='long'))e.mid*=.995;
  }
  if(i?.onWin==='counter'&&(i.counterRoute==='central'||i.counterRoute==='wide')){
    const q=quality(r.counter,['Pace','Acceleration','Off the Ball','Decisions']);
    const gap=o?.line==='high'?.012:o?.line==='deep'?-.005:.004;
    e.atk*=1+(r.counter.length?bound((q-10)*.0015+gap,-.015,.025):-.012);
    e.mid*=.997;
  }
  if(i?.blockStructure==='compact'){
    const q=quality(r.cover,['Positioning','Teamwork','Anticipation']);
    const cover=Math.min(1,r.cover.length/3);
    e.def*=1+cover*(.008+(q-10)*.001)-(1-cover)*.01-(o?.approach==='flanks'?.014:0);
    e.oppMid*=1.008;
  }else if(i?.blockStructure==='layered'){
    const q=quality(r.cover,['Positioning','Anticipation','Tackling']);
    const cover=Math.min(1,r.cover.length/2)*Math.min(1,r.deeper/2);
    e.def*=1+cover*(.008+(q-10)*.001)-(1-cover)*.012-(o?.passing==='direct'?.008:0);
    e.oppMid*=1-.005*cover;
  }
  return {mid:bound(e.mid,.97,1.03),atk:bound(e.atk,.975,1.025),def:bound(e.def,.975,1.025),pass:bound(e.pass,-1.5,1.5),oppMid:bound(e.oppMid,.99,1.01)};
}

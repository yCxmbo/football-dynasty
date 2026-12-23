import type { RoutineKind, Routines } from './routines';
export interface RestartMarker {id:string;x:number;y:number}
export type RestartLayout=RestartMarker[];
type Attrs=Record<string,number|undefined>;
export interface RestartPlayer {id:string;attrs:Attrs}
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
const snap=(n:number)=>Math.round(clamp(n,5,95)/5)*5;
export function normalizeRestartLayout(value:unknown):RestartLayout|undefined{
  if(!Array.isArray(value)||!value.length||value.length>10)return;
  const result:RestartLayout=[];
  for(const v of value){
    if(!v||typeof v.id!=='string'||!v.id||v.id.length>128||typeof v.x!=='number'||typeof v.y!=='number'||!Number.isFinite(v.x)||!Number.isFinite(v.y))return;
    const p={id:v.id,x:snap(v.x),y:snap(v.y)};
    if(result.some(q=>q.id===p.id||Math.hypot(p.x-q.x,p.y-q.y)<8))return;
    result.push(p);
  }
  return result;
}
export const restartLayoutKey=(layout:unknown):string=>normalizeRestartLayout(layout)?.map(p=>p.x+','+p.y).sort().join(';')??'';
export function defaultRestartLayout(kind:RoutineKind,ids:readonly string[]):RestartLayout{
  const attacking=!kind.endsWith('Defence');
  const coords=attacking?[[35,80],[65,80],[25,55],[75,55],[50,50],[25,30],[40,20],[55,20],[75,30],[50,35]]:[[35,20],[65,20],[20,30],[80,30],[40,35],[60,35],[20,50],[50,50],[80,50],[50,75]];
  return [...new Set(ids.filter(Boolean))].slice(0,10).map((id,i)=>({id,x:coords[i][0],y:coords[i][1]}));
}
export function moveRestartMarker(layout:RestartLayout,id:string,x:number,y:number):RestartLayout|undefined{
  if(!layout.some(p=>p.id===id)||!Number.isFinite(x)||!Number.isFinite(y))return;
  return normalizeRestartLayout(layout.map(p=>p.id===id?{id,x,y}:p));
}
const mode=(r:Routines|undefined,k:RoutineKind)=>k==='corner'||k==='cornerDefence'?r?.corner:k==='fk'||k==='fkDefence'?r?.fk:r?.throwIn;
/** Canonical delivery is shown from the left; a right-side delivery mirrors the diagram. */
function target(p:RestartMarker,kind:RoutineKind,style:string|undefined){
  if(kind==='throwIn'||kind==='throwDefence')return style==='long'?p.y<=35:style==='quick'?p.y<=50&&p.x<=65:p.x<=40&&p.y<=60;
  if(style==='near')return p.x<=45&&p.y<=35;
  if(style==='far')return p.x>=55&&p.y<=35;
  if(style==='central'||style==='cross')return p.x>=30&&p.x<=70&&p.y<=35;
  if(style==='edge'||style==='second-ball')return p.y>=35&&p.y<=55;
  if(style==='short')return p.x<=40&&p.y<=50;
  if(kind==='fkDefence'&&(style==='shoot'||style==='mixed'||!style))return p.x>=30&&p.x<=70&&p.y<=45;
  return p.y<=40;
}
const configured=(r:Routines|undefined,k:RoutineKind)=>normalizeRestartLayout(r?.layouts?.[k]);
function active(r:Routines|undefined,k:RoutineKind,eligible:RestartPlayer[]){
  const layout=configured(r,k);
  const ids=new Map(eligible.map(p=>[p.id,p]));
  return layout?.flatMap(p=>{const player=ids.get(p.id);return player?[{...p,attrs:player.attrs}]:[];})??[];
}
function quality(p:RestartPlayer,keys:string[]){return keys.reduce((sum,k)=>sum+clamp(p.attrs[k]??10,1,20),0)/keys.length;}
export function restartReceiverFactor(r:Routines|undefined,k:'corner'|'fk'|'throwIn',id:string):number{
  const p=configured(r,k)?.find(p=>p.id===id);
  return p?target(p,k,mode(r,k))?1.6:p.y>=65?.55:.85:1;
}
/** Modest aggregate restart modifiers from actual available assignments; no ball physics implied. */
export function restartAttackFactor(r:Routines|undefined,k:'corner'|'fk'|'throwIn',eligible:RestartPlayer[]):number{
  const ps=active(r,k,eligible);if(!ps.length)return 1;
  const style=mode(r,k),targets=ps.filter(p=>target(p,k,style));
  const keys=style==='short'||style==='quick'?['First Touch','Off the Ball','Passing']:style==='edge'||style==='second-ball'?['Long Shots','Composure','Anticipation']:['Heading','Jumping Reach','Off the Ball'];
  const q=targets.length?targets.reduce((n,p)=>n+quality({id:p.id,attrs:p.attrs},keys),0)/targets.length:10;
  return clamp(1+(Math.min(3,targets.length)-1)*.025+(q-10)*.004-(targets.length===0?.04:0),.92,1.08);
}
export function restartDefenceFactor(r:Routines|undefined,k:'cornerDefence'|'fkDefence'|'throwDefence',att:Routines|undefined,eligible:RestartPlayer[]):number{
  const ps=active(r,k,eligible);if(!ps.length)return 1;
  const targets=ps.filter(p=>target(p,k,mode(att,k)));
  const q=targets.length?targets.reduce((n,p)=>n+quality({id:p.id,attrs:p.attrs},['Marking','Positioning','Anticipation']),0)/targets.length:10;
  return clamp(1-(Math.min(4,targets.length)-2)*.018-(q-10)*.003,.93,1.07);
}
export function restartCounterFactor(r:Routines|undefined,k:'corner'|'fk',eligible:RestartPlayer[]):number{
  const ps=active(r,k,eligible);if(!ps.length)return 1;
  const cover=ps.filter(p=>p.y>=65).length;
  return clamp(1+(2-cover)*.1,.75,1.2);
}

/* Set-piece routines for your side: where corners go, whether free kicks are shot or crossed, and how many
   players go forward. The defaults ("mixed", "normal") are exactly the old behaviour. */
import { restartLayoutKey, type RestartLayout } from './restart-layout';
export type CornerRoutine = 'mixed' | 'near' | 'far' | 'short' | 'edge' | 'central' | 'second-ball';
export type FreeKickRoutine = 'mixed' | 'shoot' | 'cross' | 'near' | 'far' | 'short';
export type Bodies = 'fewer' | 'normal' | 'more';
export type CornerSide = 'left'|'right';
export interface CornerAttackVariant {corner:CornerRoutine; bodies:Bodies; cornerDelivery?:Routines['cornerDelivery']; cornerTarget?:string; layout?:RestartLayout}
export interface CornerDefenceVariant {cornerMarking?:Routines['cornerMarking']; cornerPosts?:Routines['cornerPosts']; cornerOutlet?:string; layout?:RestartLayout}
export interface CornerSideVariant {attack?:CornerAttackVariant; defence?:CornerDefenceVariant}
export type OtherRestartKind = 'fk'|'fkDefence'|'throwIn'|'throwDefence';
export type OtherRestartSettings = Partial<Pick<Routines,'fk'|'fkTaker'|'fkTarget'|'bodies'|'fkDefence'|'throwIn'|'throwTarget'|'throwTaker'|'throwDefence'>>;
export interface OtherRestartVariant {settings:OtherRestartSettings;layout?:RestartLayout}
export interface Routines { restartVariants?:Partial<Record<CornerSide,Partial<Record<OtherRestartKind,OtherRestartVariant>>>>; cornerVariants?:Partial<Record<CornerSide,CornerSideVariant>>; layouts?: Partial<Record<RoutineKind,RestartLayout>>; familiarity?: { clubId: string; scores: Record<string,number> }; specialists?: Partial<Record<SpecialistDuty,string>>; takerPriorities?: Partial<Record<TakerPriorityKind, string[]>>; throwIn?: 'mixed' | 'short' | 'long' | 'quick'; throwTarget?: string; throwTaker?: string; throwDefence?: 'mixed' | 'press' | 'aerial' | 'compact'; fkTarget?: string; fkTaker?:string; fkDefence?: 'mixed' | 'wall' | 'aerial' | 'short-cover'; cornerMarking?: 'mixed' | 'zonal' | 'man' | 'hybrid'; cornerPosts?: 'none' | 'near' | 'far' | 'both'; cornerOutlet?: string; cornerTarget?: string; cornerDelivery?: 'mixed' | 'inswing' | 'outswing'; corner: CornerRoutine; fk: FreeKickRoutine; bodies: Bodies }
export const DEFAULT_ROUTINES: Routines = { corner: 'mixed', fk: 'mixed', bodies: 'normal' };

/** Both flank diagrams are stored in canonical near-side coordinates (delivery from the left).
 * A right-side diagram mirrors x visually; the same model interprets both. */
export const CORNER_SIDES:CornerSide[]=['left','right'];
export function hasCornerVariants(r:Routines|undefined,phase:'attack'|'defence'):boolean {
  return CORNER_SIDES.some(side=>!!r?.cornerVariants?.[side]?.[phase]);
}
export function cornerRoutineForSide(r:Routines|undefined,side:CornerSide|undefined,phase:'attack'|'defence'):Routines|undefined {
  const variant=side?r?.cornerVariants?.[side]?.[phase]:undefined;
  if(!r||!variant)return r;
  const {layout,...settings}=variant;
  const kind=phase==='attack'?'corner':'cornerDefence';
  // An enabled variant owns its layout and receiver/outlet even when set to automatic.
  const reset=phase==='attack'?{cornerTarget:undefined,cornerDelivery:undefined}:{cornerMarking:undefined,cornerPosts:undefined,cornerOutlet:undefined};
  return {...r,...reset,...settings,layouts:{...r.layouts,[kind]:layout}};
}
export function enableCornerVariant(r:Routines,side:CornerSide,phase:'attack'|'defence') {
  const variants=r.cornerVariants??={},v=variants[side]??={};
  if(phase==='attack'&&!v.attack)v.attack={corner:r.corner,bodies:r.bodies,cornerDelivery:r.cornerDelivery,cornerTarget:r.cornerTarget,layout:r.layouts?.corner?.map(p=>({...p}))};
  if(phase==='defence'&&!v.defence)v.defence={cornerMarking:r.cornerMarking,cornerPosts:r.cornerPosts,cornerOutlet:r.cornerOutlet,layout:r.layouts?.cornerDefence?.map(p=>({...p}))};
}
export function disableCornerVariant(r:Routines,side:CornerSide,phase:'attack'|'defence'){
  const v=r.cornerVariants?.[side];if(!v)return;
  delete v[phase];
  if(!v.attack&&!v.defence)delete r.cornerVariants![side];
}
export function cornerDisplayX(x:number,side:CornerSide|undefined):number{return side==='right'?100-x:x;}

export const OTHER_RESTART_KINDS:OtherRestartKind[]=['fk','fkDefence','throwIn','throwDefence'];
const otherSettings=(r:Routines,kind:OtherRestartKind):OtherRestartSettings=>kind==='fk'?{fk:r.fk,bodies:r.bodies,fkTarget:r.fkTarget,fkTaker:r.fkTaker}:kind==='fkDefence'?{fkDefence:r.fkDefence}:kind==='throwIn'?{throwIn:r.throwIn,throwTarget:r.throwTarget,throwTaker:r.throwTaker}:{throwDefence:r.throwDefence};
export function restartVariant(r:Routines|undefined,kind:RoutineKind,side:CornerSide|undefined){
  if(!side)return;
  if(kind==='corner'||kind==='cornerDefence')return r?.cornerVariants?.[side]?.[kind==='corner'?'attack':'defence'];
  return r?.restartVariants?.[side]?.[kind];
}
export function hasRestartVariants(r:Routines|undefined,kind:RoutineKind):boolean{
  return CORNER_SIDES.some(side=>!!restartVariant(r,kind,side));
}
export function enableRestartVariant(r:Routines,kind:RoutineKind,side:CornerSide){
  if(kind==='corner'||kind==='cornerDefence'){enableCornerVariant(r,side,kind==='corner'?'attack':'defence');return;}
  const sides=r.restartVariants??={},variants=sides[side]??={};
  variants[kind]??={settings:otherSettings(r,kind),layout:r.layouts?.[kind]?.map(p=>({...p}))};
}
export function disableRestartVariant(r:Routines,kind:RoutineKind,side:CornerSide){
  if(kind==='corner'||kind==='cornerDefence'){disableCornerVariant(r,side,kind==='corner'?'attack':'defence');return;}
  const variants=r.restartVariants?.[side];if(!variants)return;
  delete variants[kind];if(!Object.keys(variants).length)delete r.restartVariants![side];
}
export function restartRoutineForSide(r:Routines|undefined,kind:RoutineKind,side:CornerSide|undefined):Routines|undefined{
  if(kind==='corner'||kind==='cornerDefence')return cornerRoutineForSide(r,side,kind==='corner'?'attack':'defence');
  const v=side?r?.restartVariants?.[side]?.[kind]:undefined;
  if(!r||!v)return r;
  // Only fields belonging to this restart are copied. Missing optional assignments mean automatic.
  const settings={...DEFAULT_ROUTINES,...v.settings};
  return {...r,...otherSettings(settings,kind),layouts:{...r.layouts,[kind]:v.layout}};
}
export function hasAttackingThrowRoutine(r:Routines|undefined):boolean {
  if(!hasRestartVariants(r,'throwIn'))return !!r?.throwIn&&r.throwIn!=='mixed';
  return CORNER_SIDES.some(side=>{const mode=restartRoutineForSide(r,'throwIn',side)?.throwIn;return !!mode&&mode!=='mixed';});
}

export const CORNERS: Array<{ id: CornerRoutine; label: string; desc: string }> = [
  { id: 'mixed', label: 'Mixed', desc: 'The taker picks: the usual balance.' },
  { id: 'near', label: 'Near post', desc: 'A whipped ball for a flick or glance: rewards Heading.' },
  { id: 'far', label: 'Far post', desc: 'Over everyone to the big men: rewards Jumping Reach and Strength.' },
  { id: 'short', label: 'Short', desc: 'Keep the ball: fewer goals, but you rarely lose it.' },
  { id: 'central', label: 'Central delivery', desc: 'Target strong aerial finishers in the middle of the box.' },
  { id: 'second-ball', label: 'Second ball', desc: 'Look for a composed finisher after a loose clearance.' },
  { id: 'edge', label: 'Edge of the box', desc: 'Cut back for a shot: rewards Long Shots.' },
];
export const FREE_KICKS: Array<{ id: FreeKickRoutine; label: string; desc: string }> = [
  { id: 'mixed', label: 'Mixed', desc: 'Shoot when in range, otherwise play it in.' },
  { id: 'shoot', label: 'Shoot', desc: 'Always go for goal: best with a great free-kick taker.' },
  { id: 'cross', label: 'Cross', desc: 'Always swing it in for a header: best with strong headers.' },
  { id: 'near', label: 'Near-post free kick', desc: 'Find a quick header at the near post.' },
  { id: 'far', label: 'Far-post free kick', desc: 'Deliver to a strong aerial receiver.' },
  { id: 'short', label: 'Short free kick', desc: 'Pass to a nearby player for a long-range attempt.' },
];
export const BODIES: Array<{ id: Bodies; label: string; desc: string }> = [
  { id: 'fewer', label: 'Fewer forward', desc: 'Safer: fewer goals from set pieces, no counter risk.' },
  { id: 'normal', label: 'Normal', desc: 'The centre-backs go up; the rest hold.' },
  { id: 'more', label: 'More forward', desc: 'More goals, but a real risk of being caught on the counter.' },
];

type A = Record<string, number | undefined>;
const at = (a: A, k: string) => a[k] ?? 10;
/** How dangerous your best three in the air are: [heading, physical] on a 1–20 scale. */
export function aerial(players: A[]) {
  const top = players.slice().sort((x, y) => at(y, 'Heading') + at(y, 'Jumping Reach') - (at(x, 'Heading') + at(x, 'Jumping Reach'))).slice(0, 3);
  if (!top.length) return { head: 10, phys: 10, long: 10 };
  const avg = (f: (a: A) => number) => top.reduce((s, a) => s + f(a), 0) / top.length;
  const shooters = players.slice().sort((x, y) => at(y, 'Long Shots') - at(x, 'Long Shots')).slice(0, 2);
  return { head: avg((a) => at(a, 'Heading')), phys: avg((a) => (at(a, 'Jumping Reach') + at(a, 'Strength')) / 2), long: shooters.reduce((s, a) => s + at(a, 'Long Shots'), 0) / Math.max(1, shooters.length) };
}

/** Multiplier on the chance a corner ends in a goal, for this routine and these players. */
export function cornerFactor(r: Routines, air: ReturnType<typeof aerial>) {
  let k = 1;
  if (r.corner === 'near') k = 0.8 + (air.head / 20) * 0.4;
  if (r.corner === 'far') k = 0.7 + (air.phys / 20) * 0.6;
  if (r.corner === 'short') k = 0.6;
  if (r.corner === 'central') k = 0.8 + air.head / 50;
  if (r.corner === 'second-ball') k = 0.65 + air.long / 40;
  if (r.corner === 'edge') k = 0.5 + (air.long / 20) * 0.6;
  if (r.cornerDelivery === 'inswing' && (r.corner === 'near' || r.corner === 'central')) k *= 1.06;
  if (r.cornerDelivery === 'outswing' && (r.corner === 'far' || r.corner === 'edge' || r.corner === 'second-ball')) k *= 1.06;

  return k * (r.bodies === 'more' ? 1.25 : r.bodies === 'fewer' ? 0.8 : 1);
}
/** Free kicks: a direct shot's chance is scaled, or the kick becomes a cross (a header, like a corner). */
export function freeKickFactor(r: Routines, air: ReturnType<typeof aerial>) {
  const b = r.bodies === 'more' ? 1.15 : r.bodies === 'fewer' ? 0.85 : 1;
  if (r.fk === 'shoot') return { direct: 1.15 * b, cross: 0 };
  if (r.fk === 'near') return { direct: 0, cross: (0.65 + air.head * 0.035) * b };
  if (r.fk === 'far') return { direct: 0, cross: (0.65 + air.phys * 0.035) * b };
  if (r.fk === 'short') return { direct: 0, cross: (0.7 + air.long * 0.025) * b };
  if (r.fk === 'cross') return { direct: 0, cross: (0.6 + (air.head / 20) * 0.8) * b };
  return { direct: 1 * b, cross: 0 };
}
/** The chance, per failed corner or crossed free kick, that the other side breaks and scores. */
export const counterRisk = (r: Routines) => (r.bodies === 'more' && r.corner !== 'short' ? 0.012 : 0);

/** Expected goals from ten corners, for the panel's estimate. */
export function estimateCorners(r: Routines, takerCorners: number, players: A[]) {
  const base = Math.min(0.032, Math.max(0.008, 0.008 + takerCorners * 0.0011));
  return Math.round(base * cornerFactor(r, aerial(players)) * 10 * 100) / 100;
}

/** Recipient weighting for configured routines, leaving legacy mixed selection unchanged. */
export function cornerRecipientWeight(r: Routines | undefined, id: string, attrs: A, base: number): number {
  const target = r?.cornerTarget === id ? 3 : 1;
  let weight = base;
  if (r?.corner === 'near') weight = at(attrs,'Heading') ** 2;
  if (r?.corner === 'far') weight = at(attrs,'Heading') * (at(attrs,'Jumping Reach')+at(attrs,'Strength')) / 2;
  if (r?.corner === 'central') weight = at(attrs,'Heading') * at(attrs,'Jumping Reach');
  if (r?.corner === 'second-ball') weight = at(attrs,'Long Shots') * at(attrs,'Anticipation');
  return Math.max(0.1,weight)*target;
}
export function cornerExecution(r: Routines | undefined, attrs: A): number {
  if (r?.corner === 'edge') return at(attrs,'Long Shots');
  if (r?.corner === 'second-ball') return (at(attrs,'Long Shots')+at(attrs,'Composure'))/2;
  if (r?.corner === 'far') return (at(attrs,'Heading')+at(attrs,'Jumping Reach')+at(attrs,'Strength'))/3;
  return at(attrs,'Heading');
}

/** Defensive corner organization. Undefined/mixed preserves the previous conversion rate. */
export function defensiveCornerFactor(defence: Routines | undefined, attack: Routines | undefined, defenders: A[], outletAvailable = false): number {
  const marking = defence?.cornerMarking ?? 'mixed', posts = defence?.cornerPosts ?? 'none';
  let factor = 1;
  const routine = attack?.corner ?? 'mixed';
  const top = defenders.slice().sort((a,b)=>at(b,'Heading')+at(b,'Jumping Reach')-at(a,'Heading')-at(a,'Jumping Reach')).slice(0,4);
  const average = (keys:string[]) => top.length ? top.reduce((sum,p)=>sum+keys.reduce((n,k)=>n+at(p,k),0)/keys.length,0)/top.length : 10;
  if(marking==='zonal') {
    factor *= 1 - average(['Positioning','Anticipation','Heading']) * 0.004;
    if(routine==='short'||routine==='edge'||routine==='second-ball') factor *= 1.08;
  } else if(marking==='man') {
    factor *= 1 - average(['Marking','Strength','Jumping Reach']) * 0.004;
    if(routine==='central'||routine==='near') factor *= 1.05;
  } else if(marking==='hybrid') {
    factor *= 1 - average(['Marking','Positioning','Heading','Teamwork']) * 0.003;
  }
  if(posts==='both') factor *= routine==='near'||routine==='far' ? 0.95 : 1.035;
  else if(posts==='near') factor *= routine==='near' ? 0.94 : routine==='edge'||routine==='second-ball' ? 1.025 : 1;
  else if(posts==='far') factor *= routine==='far' ? 0.94 : routine==='edge'||routine==='second-ball' ? 1.025 : 1;
  // Keeping an outlet forward removes one potential defender.
  if(outletAvailable) factor *= 1.04;
  return Math.max(0.8,Math.min(1.2,factor));
}
/** Existing failed-set-piece counter risk, modestly increased by an available outlet. */
export function cornerCounterRisk(attacking: Routines, outlet?: A): number {
  const base = counterRisk(attacking);
  if(!outlet || attacking.corner==='short') return base;
  const pace=(at(outlet,'Pace')+at(outlet,'Acceleration'))/2;
  return Math.min(0.018,base + pace*0.00015);
}

/** Short routines are modeled as a pass followed by a shot, not a direct attempt. */
export function freeKickRecipientWeight(r: Routines, id: string, attrs: A, base: number): number {
  let weight = base;
  if(r.fk==='near') weight=at(attrs,'Heading')*at(attrs,'Anticipation');
  if(r.fk==='far') weight=at(attrs,'Heading')*(at(attrs,'Jumping Reach')+at(attrs,'Strength'))/2;
  if(r.fk==='short') weight=at(attrs,'Long Shots')*at(attrs,'Composure');
  return Math.max(0.1,weight)*(r.fkTarget===id?3:1);
}
export function freeKickExecution(r: Routines, attrs: A): number {
  if(r.fk==='far') return (at(attrs,'Heading')+at(attrs,'Jumping Reach')+at(attrs,'Strength'))/3;
  if(r.fk==='short') return at(attrs,'Long Shots');
  return at(attrs,'Heading');
}
/** Defensive emphasis: protect one kind of restart at a small cost elsewhere. */
export function defensiveFreeKickFactor(defence: Routines|undefined, attack: Routines|undefined, defenders:A[]):number {
  const mode=defence?.fkDefence??'mixed', routine=attack?.fk??'mixed';
  if(mode==='mixed'||!defenders.length) return 1;
  const keys=mode==='wall'?['Bravery','Positioning']:mode==='aerial'?['Heading','Jumping Reach','Marking']:['Anticipation','Positioning','Teamwork'];
  const quality=(a:A)=>keys.reduce((n,k)=>n+at(a,k),0)/keys.length;
  const top=defenders.map(quality).sort((a,b)=>b-a).slice(0,4);
  const avg=top.reduce((n,v)=>n+v,0)/top.length;
  const match=mode==='wall'?(routine==='mixed'||routine==='shoot'):mode==='aerial'?['cross','near','far'].includes(routine):routine==='short';
  return match?Math.max(0.88,1-avg*0.006):1.025;
}

/** Model the attacking subset of throw-ins. Mixed is neutral for legacy saves. */
export function throwInProfile(r:Routines|undefined,taker:A,receiver:A,defence:Routines|undefined,defenders:A[]) {
  const mode=r?.throwIn??'mixed';
  const avg=(a:A,keys:string[])=>keys.reduce((n,k)=>n+at(a,k),0)/keys.length;
  const delivery=mode==='long'?avg(taker,['Long Throws','Strength']):mode==='quick'?avg(taker,['Decisions','Passing']):avg(taker,['Passing','Technique']);
  const execution=mode==='long'?avg(receiver,['Heading','Jumping Reach','Strength']):mode==='quick'?avg(receiver,['Acceleration','Off the Ball','Finishing']):avg(receiver,['First Touch','Passing','Decisions']);
  const defenceMode=defence?.throwDefence??'mixed';
  const keys=defenceMode==='aerial'?['Heading','Jumping Reach','Marking']:defenceMode==='press'?['Work Rate','Anticipation','Tackling']:['Positioning','Teamwork','Anticipation'];
  const sorted=defenders.map(d=>avg(d,keys)).sort((a,b)=>b-a).slice(0,4);
  const quality=sorted.length?sorted.reduce((n,v)=>n+v,0)/sorted.length:10;
  const matched=defenceMode==='aerial'?mode==='long':defenceMode==='press'?mode==='short':defenceMode==='compact'?mode==='quick':false;
  const protection=defenceMode==='mixed'?1:matched?1-quality*.007:1.025;
  const retain=mode==='short'?0.78:mode==='quick'?0.65:mode==='long'?0.48:0.65;
  const retention=Math.max(.2,Math.min(.95,retain+(delivery+execution-20)*.007-(matched?quality*.004:0)));
  const shot=mode==='long'?.18:mode==='quick'?.12:mode==='short'?.035:0;
  const xg=Math.max(.015,Math.min(.16,(mode==='long'?.065:mode==='quick'?.085:.045)*(0.75+delivery*.025)*protection));
  return {retention,shot,xg,execution};
}
export function throwReceiverWeight(r:Routines, id:string, attrs:A) {
  const mode=r.throwIn;
  const base=mode==='long'?at(attrs,'Heading')*at(attrs,'Jumping Reach'):mode==='quick'?at(attrs,'Acceleration')*at(attrs,'Off the Ball'):at(attrs,'First Touch')*at(attrs,'Passing');
  return Math.max(1,base)*(r.throwTarget===id?3:1);
}

export type TakerPriorityKind = 'pen' | 'fk' | 'corner' | 'cornerLeft' | 'cornerRight';
/** Ordered, unique choices, ignoring players who cannot take the restart. */
export function eligiblePriorities(list: readonly string[]|undefined, eligible: readonly string[]):string[] {
  const allowed=new Set(eligible);
  return [...new Set(list??[])].filter(id=>allowed.has(id));
}
export function orderedTakers(r:Routines|undefined,kind:'pen'|'fk'|'corner',eligible:readonly string[],primary?:string,side?:'left'|'right'):string[] {
  const specific=kind==='corner'&&side?r?.takerPriorities?.[side==='left'?'cornerLeft':'cornerRight']:undefined;
  return eligiblePriorities([...(specific??[]),...(r?.takerPriorities?.[kind]??[]),...(primary?[primary]:[])],eligible);
}

export const SPECIALIST_DUTIES = [
  {id:'near',label:'Near-post runner',phase:'attack',keys:['Heading','Anticipation','Acceleration']},
  {id:'far',label:'Far-post target',phase:'attack',keys:['Heading','Jumping Reach','Strength']},
  {id:'central',label:'Central aerial threat',phase:'attack',keys:['Heading','Jumping Reach','Off the Ball']},
  {id:'edge',label:'Edge-of-box shooter',phase:'attack',keys:['Long Shots','Technique','Composure']},
  {id:'second',label:'Second-ball specialist',phase:'attack',keys:['Anticipation','Long Shots','Decisions']},
  {id:'cover',label:'Stay back against counters',phase:'attack',keys:['Positioning','Pace','Tackling']},
  {id:'marker',label:'Defensive aerial marker',phase:'defence',keys:['Marking','Heading','Jumping Reach']},
  {id:'nearGuard',label:'Near-post guard',phase:'defence',keys:['Positioning','Anticipation','Heading']},
  {id:'farGuard',label:'Far-post guard',phase:'defence',keys:['Positioning','Jumping Reach','Heading']},
] as const;
export type SpecialistDuty=typeof SPECIALIST_DUTIES[number]['id'];
export function specialistQuality(duty:SpecialistDuty,attrs:A):number {
  const keys=SPECIALIST_DUTIES.find(d=>d.id===duty)!.keys;
  return Math.max(1,Math.min(20,keys.reduce((n,k)=>n+at(attrs,k),0)/keys.length));
}
export type SpecialistPlayer={id:string;attrs:A};
export function assignedSpecialist(r:Routines|undefined,duty:SpecialistDuty,eligible:SpecialistPlayer[]):SpecialistPlayer|undefined {
  const id=r?.specialists?.[duty];
  return id?eligible.find(p=>p.id===id):undefined;
}
export function specialistReceiverFactor(r:Routines|undefined,id:string,attrs:A,kind:'corner'|'fk'):number {
  if(!r?.specialists)return 1;
  const mode=kind==='corner'?r.corner:r.fk;
  const duty:SpecialistDuty|undefined=mode==='near'?'near':mode==='far'?'far':mode==='central'||mode==='cross'?'central':mode==='edge'||(kind==='fk'&&mode==='short')?'edge':mode==='second-ball'?'second':undefined;
  if(r.specialists.cover===id)return 0.2;
  return duty&&r.specialists[duty]===id?1.5+specialistQuality(duty,attrs)/20:1;
}
export function specialistDefenceFactor(r:Routines|undefined,attack:Routines|undefined,eligible:SpecialistPlayer[]):number {
  let factor=1;
  const routine=attack?.corner??'mixed';
  const marker=assignedSpecialist(r,'marker',eligible);
  if(marker&&!['short','edge','second-ball'].includes(routine))factor*=1-specialistQuality('marker',marker.attrs)*.002;
  const guardDuty=routine==='near'?'nearGuard':routine==='far'?'farGuard':undefined;
  const guard=guardDuty&&((r?.cornerPosts==='both')||(r?.cornerPosts===routine))?assignedSpecialist(r,guardDuty,eligible):undefined;
  if(guard&&guardDuty&&guard.id!==marker?.id)factor*=1-specialistQuality(guardDuty,guard.attrs)*.002;
  return Math.max(.92,factor);
}
export function specialistCounterCover(r:Routines|undefined,eligible:SpecialistPlayer[]):number {
  const cover=assignedSpecialist(r,'cover',eligible);
  return cover?1-specialistQuality('cover',cover.attrs)*.015:1;
}

export type RoutineKind = 'corner'|'fk'|'throwIn'|'cornerDefence'|'fkDefence'|'throwDefence';
export const ROUTINE_KINDS: RoutineKind[]=['corner','fk','throwIn','cornerDefence','fkDefence','throwDefence'];
/** Key by actual routine settings, not player IDs; switching plans retains previously learned knowledge. */
export function routineKey(r:Routines,kind:RoutineKind):string {
  const settings=kind==='corner'?[r.corner,r.cornerDelivery??'mixed',r.bodies]:kind==='fk'?[r.fk,r.bodies]:kind==='throwIn'?[r.throwIn??'mixed']:kind==='cornerDefence'?[r.cornerMarking??'mixed',r.cornerPosts??'none']:kind==='fkDefence'?[r.fkDefence??'mixed']:[r.throwDefence??'mixed'];
  const layout=restartLayoutKey(r.layouts?.[kind]);
  return [kind,...settings,...(layout?['layout',layout]:[])].join(':');
}
/** Training shares the usual gain across distinct active flank configurations. */
export function activeRoutineKeys(r:Routines,kind:RoutineKind):string[]{
  const plans=CORNER_SIDES.map(side=>restartRoutineForSide(r,kind,side)??r);
  return [...new Set(plans.filter(p=>kind!=='throwIn'||(p.throwIn&&p.throwIn!=='mixed')).map(p=>routineKey(p,kind)))];
}
export function routineKnowledge(r:Routines|undefined,kind:RoutineKind,clubId?:string):number {
  if(!r?.familiarity||(clubId!==undefined&&r.familiarity.clubId!==clubId))return 50;
  return Math.max(0,Math.min(100,r.familiarity.scores[routineKey(r,kind)]??50));
}
export function routineLearningFactor(r:Routines|undefined,kind:RoutineKind):number {
  const delta=(routineKnowledge(r,kind)-50)*.0004;
  return 1+(kind.endsWith('Defence')?-delta:delta);
}
export function learnRoutineKey(r:Routines,clubId:string,key:string,gain:number) {
  if(!r.familiarity||r.familiarity.clubId!==clubId)r.familiarity={clubId,scores:{}};
  r.familiarity.scores[key]=Math.max(0,Math.min(100,(r.familiarity.scores[key]??50)+Math.max(0,gain)));
}

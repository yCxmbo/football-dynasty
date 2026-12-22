import { layoutOf, shapeMap, slotsOf } from './match';
import { phaseFormation, phaseRolePlan, type PhaseRoleSource } from './phase-roles';
import type { PartnershipMap } from './partnerships';

export type FlankRun = 'auto' | 'overlap' | 'underlap' | 'hold';
export interface MovementPolicy { left: FlankRun; right: FlankRun; restDefence: 'balanced' | 'secure' | 'commit' }
export function normalizeMovementPolicy(p?: Partial<MovementPolicy>): MovementPolicy {
  const flank=(v:unknown):FlankRun=>v==='overlap'||v==='underlap'||v==='hold'?v:'auto';
  return {left:flank(p?.left),right:flank(p?.right),restDefence:p?.restDefence==='secure'||p?.restDefence==='commit'?p.restDefence:'balanced'};
}
export interface MovementLink { from: number; to: number; kind: 'overlap'|'underlap'|'drop-run'|'inversion'; familiarity: number }

/** Planned connections in the in-possession slot order, using the same mapping as phase roles.
 * These modest unit-strength modifiers are not simulated player trajectories. */
export function positionalMovement(s: PhaseRoleSource, xi: readonly (string|null|undefined)[], raw: MovementPolicy, maps: Record<string,PartnershipMap|undefined> = {}) {
  const p=normalizeMovementPolicy(raw), formation=phaseFormation(s,'attack');
  const layout=layoutOf(formation), slots=slotsOf(formation), roles=phaseRolePlan(s,'attack');
  const ids: (string|null|undefined)[]=[];
  shapeMap(s.formation,formation).forEach((j,i)=>{ids[j]=xi[i];});
  const active=layout.map((_,i)=>i).filter(i=>i>0&&!!ids[i]);
  const links: MovementLink[]=[];
  const used=new Set<number>();
  const has=(i:number,rs:string[])=>rs.includes(roles[i].role);
  const add=(from:number,to:number,kind:MovementLink['kind'])=>{
    const a=ids[from]!,b=ids[to]!;
    const familiarity=Math.max(0,Math.min(1,Math.min(maps[a]?.[b]??0,maps[b]?.[a]??0)/900));
    links.push({from,to,kind,familiarity});used.add(from);used.add(to);
  };
  for(const side of ['left','right'] as const){
    const mode=p[side], lane=active.filter(i=>side==='left'?layout[i][0]<45:layout[i][0]>55);
    if(mode==='hold')continue;
    const candidates:{from:number;to:number;kind:MovementLink['kind'];distance:number}[]=[];
    for(const from of lane)for(const to of lane){
      if(from===to||layout[from][1]<=layout[to][1]+6)continue;
      const distance=Math.hypot(layout[from][0]-layout[to][0],layout[from][1]-layout[to][1]);
      if(distance>58)continue;
      if((mode==='auto'||mode==='overlap')&&has(from,['fb','wb','cwb'])&&roles[from].duty==='A'&&has(to,['if','iw','raum']))
        candidates.push({from,to,kind:'overlap',distance});
      if((mode==='auto'||mode==='underlap')&&((has(from,['iwb','mez','sv'])&&roles[from].duty==='A'))&&has(to,['w','wm','cw'])&&roles[to].duty!=='D')
        candidates.push({from,to,kind:'underlap',distance});
      if(mode==='auto'&&has(from,['ifb','iwb'])&&roles[from].duty!=='A'&&has(to,['w','wm','cw'])&&roles[to].duty!=='D')
        candidates.push({from,to,kind:'inversion',distance});
    }
    // A runner and its partner cannot stack several bonuses on the same flank.
    candidates.sort((a,b)=>a.distance-b.distance||a.from-b.from||a.to-b.to);
    const best=candidates[0];if(best)add(best.from,best.to,best.kind);
  }
  for(const from of active.filter(i=>!used.has(i)&&has(i,['f9','dlf','sof'])&&roles[i].duty==='S')){
    const runners=active.filter(i=>i!==from&&!used.has(i)&&has(i,['ss','sv','af','if','raum','mez','lam'])&&roles[i].duty==='A'&&Math.abs(layout[i][0]-layout[from][0])<=35&&Math.abs(layout[i][1]-layout[from][1])<=35);
    runners.sort((a,b)=>Math.hypot(layout[a][0]-layout[from][0],layout[a][1]-layout[from][1])-Math.hypot(layout[b][0]-layout[from][0],layout[b][1]-layout[from][1]));
    if(runners.length)add(from,runners[0],'drop-run');
  }
  const cover=active.filter(i=>layout[i][1]>=45&&roles[i].duty==='D'&&(slots[i]==='CB'||has(i,['anc','hb','dm','dlp','ifb','iwb','cov','prp','td'])));
  const forwardRuns=active.filter(i=>(has(i,['fb','wb','cwb','iwb','sv','mez'])&&roles[i].duty==='A')||(has(i,['lib'])&&roles[i].duty==='S')).length;
  const required=forwardRuns>=2?4:3;
  const deficit=Math.max(0,required-cover.length);
  const commitment=p.restDefence==='secure'?0.7:p.restDefence==='commit'?1.25:1;
  const quality=(l:MovementLink)=>0.65+0.35*l.familiarity;
  const attack=links.reduce((a,l)=>a+(l.kind==='inversion'?0:l.kind==='drop-run'?.009:.008)*quality(l),0);
  const midfield=links.reduce((a,l)=>a+(l.kind==='inversion'?.008:l.kind==='underlap'?.004:0)*quality(l),0);
  return {formation,ids,layout,links,cover,required,forwardRuns,attack:1+Math.min(.025,attack*commitment),
    midfield:1+Math.min(.018,midfield*commitment),
    transitionDefence:1-Math.min(.04,deficit*(forwardRuns>0?.012:.006)*commitment)};
}

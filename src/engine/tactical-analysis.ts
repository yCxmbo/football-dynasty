import { layoutOf, shapeMap, slotsOf } from './match';
import { phaseFormation, phaseRolePlan, type PhaseRoleSource, type RolePhase } from './phase-roles';
import { roleStars, slotShape } from './roles';
import type { Instructions } from './instructions';
import type { Player } from './types';

type AnalysisPlayer = Pick<Player,'id'|'name'|'attributes'>;
export type Lane = 'left'|'centre'|'right';
export interface ProjectedPass { from:number; to:number; score:number; distance:number }
const laneOf=(x:number):Lane=>x<100/3?'left':x>200/3?'right':'centre';
const emptyLanes=()=>({left:0,centre:0,right:0});
const attribute=(p:AnalysisPlayer,key:string)=>Math.max(1,Math.min(20,p.attributes[key]??10));

/** Shape-based coaching estimates only: no opponent positioning or observed passes are implied.
 * Slots and player identities use the same mapping as the live phase-role model. */
export function analyseTacticalPhase(s:PhaseRoleSource, phase:RolePhase, xi:readonly (AnalysisPlayer|undefined|null)[], instr?:Partial<Instructions>){
  const formation=phaseFormation(s,phase),layout=layoutOf(formation),slots=slotsOf(formation),roles=phaseRolePlan(s,phase);
  const players:(AnalysisPlayer|undefined|null)[]=[];
  shapeMap(s.formation,formation).forEach((j,i)=>{players[j]=xi[i];});
  const active=layout.map((_,i)=>i).filter(i=>!!players[i]);
  const outfield=active.filter(i=>i!==0);
  const advanced=outfield.filter(i=>layout[i][1]<=42);
  const attackLanes=emptyLanes(),defenceLanes=emptyLanes();
  for(const i of advanced)attackLanes[laneOf(layout[i][0])]++;
  const cover=outfield.filter(i=>layout[i][1]>=52&&slotShape(roles[i]).w[0]>=.35);
  for(const i of cover)defenceLanes[laneOf(layout[i][0])]++;
  const fit=outfield.map(i=>({slot:i,stars:roleStars(players[i]!,roles[i].role)}));
  const avgFit=fit.length?Math.round(fit.reduce((a,v)=>a+v.stars,0)/fit.length*10)/10:0;
  const misfits=fit.filter(v=>v.stars<2.5);
  const maxDistance=instr?.passing==='short'?37:instr?.passing==='direct'?70:50;
  const passes:ProjectedPass[]=[];
  if(phase==='attack'){
    for(const from of active){
      const options:ProjectedPass[]=[];
      for(const to of outfield){
        if(from===to)continue;
        const [a,b]=layout[from], [x,y]=layout[to];
        const progress=b-y, distance=Math.hypot((x-a)*.8,progress);
        // Only forward outlets; not a completed pass or an expectation of success.
        if(progress<5||distance<7||distance>maxDistance)continue;
        const sender=players[from]!,receiver=players[to]!;
        const technique=(attribute(sender,'Passing')+attribute(sender,'Vision')+attribute(receiver,'First Touch'))/60;
        const lengthFit=instr?.passing==='direct'?Math.min(1,progress/36):1-distance/maxDistance;
        const widthFit=instr?.approach==='flanks'&&laneOf(x)!=='centre'?.08:instr?.approach==='middle'&&laneOf(x)==='centre'?.08:0;
        const roleFit=(['bpd','dlp','ap','rpm','reg','wp','lib'].includes(roles[from].role)?.035:0)+(roles[to].duty==='A'?.035:0);
        const score=Math.max(0,Math.min(1,.50*technique+.23*lengthFit+.12*Math.min(1,progress/25)+widthFit+roleFit));
        options.push({from,to,score,distance});
      }
      options.sort((a,b)=>b.score-a.score||a.to-b.to);
      passes.push(...options.slice(0,2));
    }
  }
  const reached=new Set(active.filter(i=>layout[i][1]>=68));
  for(let pass=0;pass<active.length;pass++){
    const size=reached.size;
    for(const link of passes)if(reached.has(link.from))reached.add(link.to);
    if(reached.size===size)break;
  }
  const reachableAdvanced=advanced.filter(i=>reached.has(i));
  const unreachableAdvanced=phase==='attack'?advanced.filter(i=>!reached.has(i)):[];
  return {formation,layout,slots,roles,players,active,advanced,attackLanes,defenceLanes,cover,fit:avgFit,misfits,passes,reachableAdvanced,unreachableAdvanced};
}

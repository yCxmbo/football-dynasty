import type {Formation} from './match';
import type {RolePhase} from './phase-roles';
import type {Player} from './types';
export type PhaseKnowledge=NonNullable<Player['phaseKnowledge']>;
export const phaseKnowledge=(p:Player)=>p.phaseKnowledge?.clubId===p.clubId?p.phaseKnowledge:undefined;
export const phaseShapeKnowledge=(k:PhaseKnowledge|undefined,phase:RolePhase,shape:Formation)=>Math.max(0,Math.min(100,k?.[phase]?.[shape]??50));
export function learnPhaseShape(p:Player,phase:RolePhase,shape:Formation,gain:number){
  if(!Number.isFinite(gain)||gain<=0)return;
  const k:PhaseKnowledge=phaseKnowledge(p)??{clubId:p.clubId,attack:{},defence:{}};
  k[phase][shape]=Math.min(100,phaseShapeKnowledge(k,phase,shape)+gain);
  p.phaseKnowledge=k;
}
export function phaseReadiness(knowledge:readonly (PhaseKnowledge|undefined)[],phase:RolePhase,shape:Formation){
  return knowledge.length?knowledge.reduce((n,k)=>n+phaseShapeKnowledge(k,phase,shape),0)/knowledge.length:50;
}
/** Neutral for old saves; max 0.5% improvement over neutral per phase. */
export const phaseReadinessFactor=(readiness:number)=>1+Math.max(0,Math.min(50,readiness-50))*.0001;

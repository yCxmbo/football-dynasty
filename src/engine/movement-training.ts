import { trainingLearningFactor } from './training-load';
import type { GameState, Player } from './types';
import type { Formation } from './match';
import { learnPlayerShapes } from './player-familiarity';
import {learnPhaseShape} from './phase-familiarity';
import type {RolePhase} from './phase-roles';

export const attackingShare=(s:Pick<GameState,'training'>)=>s.training.movementFocus==='attack'?.8:s.training.movementFocus==='defence'?.2:.5;
export function phaseTrainingPlan(s: Pick<GameState, 'training' | 'formation' | 'attFormation' | 'defFormation'>,fraction=1): Array<{phase:RolePhase;shape:Formation;gain:number}> {
  const count = Object.values(s.training.week).flat().filter(x => x === 'tactical').length;
  const budget = Math.min(6, count * 1.5) * ({ low: 0.8, normal: 1, high: 1.2 }[s.training.intensity])*Math.max(0,Math.min(1,fraction));
  const share=attackingShare(s);
  return [{phase:'attack',shape:s.attFormation??s.formation,gain:budget*share},{phase:'defence',shape:s.defFormation??s.formation,gain:budget*(1-share)}];
}
export function movementTrainingPlan(s: Pick<GameState, 'training' | 'formation' | 'attFormation' | 'defFormation'>,fraction=1): Array<{shape:Formation;gain:number}>{
  const rows=phaseTrainingPlan(s,fraction),merged=new Map<Formation,number>();
  for(const {shape,gain} of rows)merged.set(shape,(merged.get(shape)??0)+gain);
  return [...merged].map(([shape,gain])=>({shape,gain}));
}
export function movementTrainingWeek(s: GameState, squad: Player[],fraction=1) {
  const plan = movementTrainingPlan(s,fraction),phases=phaseTrainingPlan(s,fraction);
  for (const p of squad) {
    if (p.clubId !== s.userClubId || p.squad !== 'First team' || p.injuredFor > 0) continue;
    const condition = Math.max(0, Math.min(100, p.condition ?? 100));
    const factor=(0.5+condition/200)*trainingLearningFactor(s.training,p);
    for (const {shape,gain} of plan) learnPlayerShapes(p,[shape],gain*factor*15);
    for (const {phase,shape,gain} of phases) learnPhaseShape(p,phase,shape,gain*factor);
  }
}

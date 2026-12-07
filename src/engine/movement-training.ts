import { trainingLearningFactor } from './training-load';
import type { GameState, Player } from './types';
import type { Formation } from './match';
import { learnPlayerShapes } from './player-familiarity';

export function movementTrainingPlan(s: Pick<GameState, 'training' | 'formation' | 'attFormation' | 'defFormation'>): Array<{ shape: Formation; gain: number }> {
  const count = Object.values(s.training.week).flat().filter(x => x === 'tactical').length;
  const budget = Math.min(6, count * 1.5) * ({ low: 0.8, normal: 1, high: 1.2 }[s.training.intensity]);
  const focus = s.training.movementFocus ?? 'balanced';
  const share = focus === 'attack' ? 0.8 : focus === 'defence' ? 0.2 : 0.5;
  const attack = s.attFormation ?? s.formation, defence = s.defFormation ?? s.formation;
  if (attack === defence) return [{ shape: attack, gain: budget }];
  return [{ shape: attack, gain: budget * share }, { shape: defence, gain: budget * (1-share) }];
}
export function movementTrainingWeek(s: GameState, squad: Player[]) {
  const plan = movementTrainingPlan(s);
  for (const p of squad) {
    if (p.clubId !== s.userClubId || p.squad !== 'First team' || p.injuredFor > 0) continue;
    const condition = Math.max(0, Math.min(100, p.condition ?? 100));
    const readiness = 0.5 + condition/200;
    for (const {shape,gain} of plan) {
      // Existing learning helper awards six points per 90 equivalent minutes.
      learnPlayerShapes(p, [shape], gain * readiness * trainingLearningFactor(s.training,p) * 15);
    }
  }
}

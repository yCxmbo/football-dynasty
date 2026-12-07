import { trainingLearningFactor } from './training-load';
import type { GameState, Player } from './types';
import type { Instructions } from './instructions';
export type TransitionKnowledge = { counter: number; recovery: number; press: number };
const neutral = (): TransitionKnowledge => ({ counter: 50, recovery: 50, press: 50 });
export function transitionKnowledge(p: Player): TransitionKnowledge {
  return p.transitionKnowledge?.clubId === p.clubId ? p.transitionKnowledge : neutral();
}
export function transitionTrainingWeek(s: GameState, squad: Player[]) {
  const count = Object.values(s.training.week).flat().filter(x => x === 'matchprep').length;
  const gain = Math.min(4, count * 1.5) * ({low:0.8,normal:1,high:1.2}[s.training.intensity]);
  if (!gain) return;
  for (const p of squad) {
    if (p.clubId !== s.userClubId || p.squad !== 'First team' || p.injuredFor > 0) continue;
    const k = transitionKnowledge(p), readiness = 0.5 + Math.max(0,Math.min(100,p.condition ?? 100))/200;
    const add = (v:number, focus:boolean) => Math.min(100,v+gain*readiness*trainingLearningFactor(s.training,p)*(focus?1:0.25));
    p.transitionKnowledge = { clubId:p.clubId, counter:add(k.counter,s.instructions?.onWin === 'counter'), recovery:add(k.recovery,s.instructions?.onLoss === 'regroup'), press:add(k.press,s.instructions?.onLoss === 'counterpress') };
  }
}
export function lineupTransitions(xi: Player[]): TransitionKnowledge {
  if (!xi.length) return neutral();
  const ks = xi.map(transitionKnowledge);
  return { counter:ks.reduce((n,k)=>n+k.counter,0)/ks.length, recovery:ks.reduce((n,k)=>n+k.recovery,0)/ks.length, press:ks.reduce((n,k)=>n+k.press,0)/ks.length };
}
export function transitionModifiers(i?: Partial<Instructions>, k?: TransitionKnowledge) {
  const bonus = (v:number) => Math.max(0,Math.min(50,v-50))*0.0003;
  return { attack:1+(i?.onWin === 'counter' ? bonus(k?.counter ?? 50):0), recovery:1+(i?.onLoss === 'regroup' ? bonus(k?.recovery ?? 50):0), press:1-(i?.onLoss === 'counterpress' ? bonus(k?.press ?? 50):0) };
}

/* Stable individual transfer priorities: derived from world seed and player ID.
   No new save fields or consumption of the simulation RNG. */
import { createRng } from './rng';
import type { GameState, Player } from './types';

export type TransferPriority = 'playing time' | 'ambition' | 'earnings' | 'balanced';
const priorities: TransferPriority[] = ['playing time', 'ambition', 'earnings', 'balanced'];
export function transferPriority(s: GameState, p: Pick<Player, 'id'>): TransferPriority {
  let hash = 2166136261;
  for (const c of p.id + ':transfer:' + s.seed) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  return priorities[createRng(hash >>> 0).int(0, priorities.length - 1)];
}

export function preferenceWeights(priority: TransferPriority, age: number) {
  const wage = priority === 'earnings' ? 1.35 : priority === 'playing time' ? 0.85 : 1;
  const role = (priority === 'playing time' ? 1.5 : 1) * (age <= 21 ? 1.15 : 1);
  const prestige = priority === 'ambition' ? 1.35 : priority === 'playing time' ? 0.8 : 1;
  return { wage: wage * (age >= 30 ? 1.1 : 1), role, prestige, continental: priority === 'ambition' ? 1.5 : 1 };
}

/** A small wage adjustment for a particularly attractive or unattractive move.
 * No hard refusal based only on personality; normal contract validation applies.
 */
export function preferenceWageFactor(priority: TransferPriority, reputationChange: number, roleGap: number) {
  let factor = 1;
  if (priority === 'playing time') factor += roleGap >= 1 ? 0.05 : roleGap < 0 ? -0.03 : 0;
  if (priority === 'ambition') factor += Math.max(-0.04, Math.min(0.06, -reputationChange * 0.002));
  if (priority === 'earnings') factor += 0.04;
  return factor;
}

/* Stable individual transfer priorities: derived from world seed and player ID.
   No new save fields or consumption of the simulation RNG. */
import { contractSeasonYear } from './contract-years';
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

/** Club attachment in [0, 1], derived from existing save data. */
export function clubLoyalty(s: GameState, p: Player): number {
  if (!s.clubs[p.clubId]?.league) return 0;
  const year = s.experimentalIndependentRollover ? contractSeasonYear(s, p.clubId) : s.year;
  const tenure = Math.max(0, Math.min(10, year - (p.joined ?? year)));
  return Math.min(1, tenure * 0.06 + (p.captain ? 0.2 : 0) + (p.morale === 'high' ? 0.15 : 0));
}

/** Ambitious players accept a smaller loyalty premium for a clear step up. */
export function loyaltyWageFactor(s: GameState, p: Player, buyerId: string): number {
  const change = (s.clubs[buyerId]?.reputation ?? 0) - (s.clubs[p.clubId]?.reputation ?? 0);
  const ambition = transferPriority(s, p) === 'ambition' && change >= 10 ? 0.5 : 1;
  const morale = p.morale === 'low' ? 0.25 : 1;
  return 1 + clubLoyalty(s, p) * 0.15 * ambition * morale;
}

/** Bounded recruitment tie-breaker: player willingness, not squad quality. */
export function moveAppeal(s: GameState, p: Player, buyerId: string): number {
  const change = (s.clubs[buyerId]?.reputation ?? 0) - (s.clubs[p.clubId]?.reputation ?? 0);
  const priority = transferPriority(s, p);
  const prestige = Math.max(-2, Math.min(2, change / 10)) * (priority === 'ambition' ? 1.5 : 0.5);
  return prestige - (loyaltyWageFactor(s, p, buyerId) - 1) * 20;
}

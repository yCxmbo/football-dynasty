import type { Instructions } from './instructions';

export interface PressingPlayer { condition: number; attrs: { Stamina: number }; fa?: Record<string, number> }
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/** Outfield execution capacity, neutral at ordinary attributes and fresh condition. */
export function pressingCapacity(players: PressingPlayer[]): number {
  if (!players.length) return 0.7;
  return players.reduce((sum, p) => {
    const skill = (p.attrs.Stamina + (p.fa?.['Work Rate'] ?? 10) + (p.fa?.Teamwork ?? 10)) / 3;
    return sum + clamp(1 + (skill - 10) * 0.025, 0.75, 1.25) * clamp(1 - Math.max(0, 80 - p.condition) * 0.009, 0.5, 1);
  }, 0) / players.length;
}

/** Scale only the existing pressing suppression, not unrelated defensive instructions. */
export function pressingAdjustment(i: Partial<Instructions> | undefined, capacity: number): number {
  const intensity = (i?.press === 'high' ? 0.04 : 0) + (i?.onLoss === 'counterpress' ? 0.02 : 0);
  return 1 + intensity * (1 - clamp(capacity, 0.4, 1.25));
}

export function transitionExposure(defender: Partial<Instructions> | undefined, attacker: Partial<Instructions> | undefined, capacity: number): number {
  if (defender?.line !== 'high' || attacker?.onWin !== 'counter' || (defender.press !== 'high' && defender.onLoss !== 'counterpress')) return 1;
  return 1 - Math.max(0, 1 - capacity) * 0.06;
}

/** Percentage-point adjustment to recorded passing accuracy. */
export function passingPressure(mine: Partial<Instructions> | undefined, theirs: Partial<Instructions> | undefined, capacity: number): number {
  const style = mine?.passing === 'short' ? 2 : mine?.passing === 'direct' ? -3 : 0;
  const pressure = (theirs?.press === 'high' ? 3 : theirs?.press === 'low' ? -1 : 0) + (theirs?.onLoss === 'counterpress' ? 1 : 0);
  return style - pressure * clamp(capacity, 0.4, 1.25) * (mine?.passing === 'direct' ? 0.5 : mine?.passing === 'short' ? 1.2 : 1);
}

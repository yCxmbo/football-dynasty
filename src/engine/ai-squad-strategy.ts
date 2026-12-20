import type { Club, Player } from './types';

export type SquadStrategy = 'value' | 'rebuild' | 'contend' | 'balanced';

export const SQUAD_STRATEGY_LABELS: Record<SquadStrategy, string> = {
  value: 'Value-focused recruitment',
  rebuild: 'Long-term squad rebuild',
  contend: 'Immediate competitiveness',
  balanced: 'Balanced recruitment',
};

/** Derived from current finances and senior age profile, not a permanent
 * club trait. Budget is the existing reserve-adjusted spending allowance. */
export function squadStrategy(club: Club, senior: readonly Player[], wageBill: number, budget: number): SquadStrategy {
  const headroom = club.wageBudget - wageBill;
  if (club.financialDistress?.administration || club.balance < 0 || club.ownership?.strategy === 'cost' ||
      budget <= Math.max(0, wageBill * 8) || headroom <= Math.max(0, club.wageBudget * 0.12)) return 'value';
  const averageAge = senior.length ? senior.reduce((sum, p) => sum + p.age, 0) / senior.length : 25;
  const veteranShare = senior.length ? senior.filter(p => p.age >= 30).length / senior.length : 0;
  if (averageAge >= 28.5 || veteranShare >= 0.4) return 'rebuild';
  if (club.ownership?.strategy === 'ambitious' || (club.reputation >= 80 && budget >= wageBill * 26)) return 'contend';
  return 'balanced';
}

const ratio = (cost: number, allowance: number) => Math.max(0, Math.min(1, cost / Math.max(1, allowance)));

/** Ability-point adjustments, subordinate to positional eligibility. A
 * value club considers both up-front and recurring costs; rebuild clubs
 * prioritize development runway, contenders immediate ability. */
export function squadStrategyBonus(strategy: SquadStrategy, p: Pick<Player, 'age' | 'ability' | 'potential'>,
  averageAbility: number, fee: number, budget: number, wage: number, headroom: number): number {
  const upside = Math.max(0, Math.min(40, p.potential - p.ability));
  const youth = Math.max(0, Math.min(5, 24 - p.age));
  switch (strategy) {
    case 'value': return 0.8 * youth + upside * 0.08 - 6 * ratio(fee, budget) - 5 * ratio(wage, headroom);
    case 'rebuild': return 1.5 * youth + upside * 0.18 - (p.age >= 28 ? 5 : 0);
    case 'contend': return Math.max(-5, Math.min(8, (p.ability - averageAbility) * 0.35)) + (p.age >= 24 && p.age <= 29 ? 3 : 0);
    default: return 0;
  }
}

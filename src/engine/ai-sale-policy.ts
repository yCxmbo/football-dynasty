import type { GameState, Player } from './types';
import { contractSeasonYear } from './contract-years';
import { currentRetirementPlan } from './retirement-plans';

export type SaleStance = 'blocked' | 'reluctant' | 'normal' | 'available';
export interface SaleAssessment {
  stance: SaleStance;
  feeFactor: number;
  scoreBonus: number;
}

const assessment = (stance: SaleStance): SaleAssessment => ({
  stance, feeFactor: stance === 'available' ? 0.9 : stance === 'reluctant' ? 1.25 : 1,
  scoreBonus: stance === 'available' ? 6 : stance === 'reluctant' ? -5 : 0,
});

/** Independent AI seller: assess permanent, post-retirement coverage, not
 * the raw number of players currently registered. No synthetic sales. */
export function assessAISale(s: GameState, p: Player, senior: readonly Player[], listed = false): SaleAssessment {
  const c = s.clubs[p.clubId];
  if (!c || p.squad !== 'First team') return assessment('normal');
  if (p.loan || p.preContract || currentRetirementPlan(s, p)) return assessment('blocked');
  const retained = senior.filter(q => q.id !== p.id && q.squad === 'First team' &&
    !q.loan && !q.preContract && !currentRetirementPlan(s, q));
  const cover = retained.filter(q => q.pos === p.pos);
  const minimum = p.pos === 'GK' ? 2 : 1;
  // No ordinary AI-to-AI sale may leave a thin permanent senior squad.
  if (retained.length < 18 || cover.length < minimum) return assessment('blocked');
  const credible = cover.some(q => q.ability >= p.ability - 12);
  const expiring = p.contractEnd <= contractSeasonYear(s, p.clubId);
  const valuableProspect = p.age <= 22 && p.potential - p.ability >= 20;
  if (!credible || (valuableProspect && !listed) || (retained.length < 22 && !expiring && !listed)) return assessment('reluctant');
  const surplus = cover.length >= (p.pos === 'CB' || p.pos === 'CM' ? 3 : 2);
  const averageWage = senior.reduce((sum, q) => sum + q.wage, 0) / Math.max(1, senior.length);
  const costPressure = c.balance < 0 || c.ownership?.strategy === 'cost' || averageWage * senior.length >= c.wageBudget * 0.88;
  const highWage = p.wage >= averageWage * 1.2;
  const declining = p.age >= 30 && cover.some(q => q.age < p.age && q.ability >= p.ability - 8);
  if (listed || expiring || (surplus && (declining || (costPressure && highWage)))) return assessment('available');
  return assessment('normal');
}

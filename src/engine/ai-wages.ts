import { inAdministration } from './distress';
import { currentRetirementPlan } from './retirement-plans';
import { isHuman } from './humans';
import { squadOf, wageBillOf } from './index';
import type { GameState, Player } from './types';

/** Existing wages are contractual obligations, not discretionary cuts.
 * New commitments must fit the board budget; replacement wages count net.
 */
export function aiCanCommitWage(s: GameState, clubId: string, wage: number, replacedWage = 0) {
  const c = s.clubs[clubId];
  if (!c || isHuman(s, clubId) || inAdministration(c) || c.balance < 0 || !Number.isFinite(wage) || wage < 0 || !Number.isFinite(replacedWage) || replacedWage < 0) return false;
  return wageBillOf(s, clubId) + wage - replacedWage <= c.wageBudget;
}

/** Independent retention is based on usable future depth, not overall rank
 * alone. A backup keeper or a young prospect can be more valuable than a
 * higher-rated surplus player. The existing wage remains unchanged. */
export function strategicRenewalYears(p: Player, senior: readonly Player[], rank: number, tight: boolean): number {
  const cover = senior.filter(q => q.id !== p.id && q.pos === p.pos).length;
  const essential = senior.length <= 18 || cover < (p.pos === 'GK' ? 2 : 1) || rank <= 11;
  const prospect = p.age <= 22 && p.potential - p.ability >= 15 && rank <= 22;
  if (p.age > 34 || (p.age > 32 && !essential)) return 0;
  if (tight) return essential ? 1 : 0;
  if (!essential && !prospect && rank > 16) return 0;
  if (p.age >= 32) return 1;
  if (p.age >= 30) return essential ? 2 : 1;
  return prospect ? 4 : 3;
}

/** In distress, retain essential players at existing wages on short terms.
 * Release expensive surplus players at natural expiry, never mid-contract.
 */
export function aiRenewalYears(s: GameState, p: Player, rank: number) {
  const c = s.clubs[p.clubId];
  if (!c || isHuman(s, c.id)) return 0;
  const strategic = s.experimentalIndependentRollover && p.squad === 'First team';
  if (!strategic && (p.age > 32 || rank > 16)) return 0;
  const squad = squadOf(s, c.id).filter(q => q.squad === 'First team');
  const tight = inAdministration(c) || c.balance < 0 || wageBillOf(s, c.id) > c.wageBudget;
  if (strategic) {
    if (p.loan || p.preContract || currentRetirementPlan(s, p)) return 0;
    const future = squad.filter(q => !q.loan && !q.preContract && !currentRetirementPlan(s, q));
    return strategicRenewalYears(p, future, rank, tight);
  }
  if (!tight) return p.age >= 30 ? 1 : 3;
  const essential = squad.length <= 18 || rank <= 11 || squad.filter(q => q.pos === p.pos).length <= (p.pos === 'GK' ? 2 : 1);
  return essential ? 1 : 0;
}

/** Reduced squad target for financially constrained clubs: 18 players,
 * including two goalkeepers and coverage across all primary positions. */
export const RECOVERY_SQUAD_TEMPLATE: Player['pos'][] = ['GK','GK','CB','CB','CB','LB','LB','RB','RB','DM','CM','CM','AM','LW','RW','ST','ST','DM'];
export function constrainedSquad(s: GameState, clubId: string) {
  const c = s.clubs[clubId];
  return !!c && (inAdministration(c) || c.balance < 0 || wageBillOf(s, clubId) >= c.wageBudget);
}
/** Emergency coverage exception: only for a missing position in the reduced
 * template. New contracts use a modest wage ceiling, not a cut to existing pay. */
export function emergencyCoverageWage(reputation: number) {
  return Math.max(1500, Math.round(Math.max(0, reputation) * 50 / 500) * 500);
}

import { inAdministration } from './distress';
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

/** In distress, retain essential players at existing wages on short terms.
 * Release expensive surplus players at natural expiry, never mid-contract.
 */
export function aiRenewalYears(s: GameState, p: Player, rank: number) {
  const c = s.clubs[p.clubId];
  if (!c || isHuman(s, c.id) || p.age > 32 || rank > 16) return 0;
  const squad = squadOf(s, c.id).filter(q => q.squad === 'First team');
  const tight = inAdministration(c) || c.balance < 0 || wageBillOf(s, c.id) > c.wageBudget;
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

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

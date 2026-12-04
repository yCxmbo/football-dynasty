import { ownershipOf, contributeOwnerFunds } from './ownership';
import type { Club, GameState } from './types';

export interface FinancialDistress {
  deficitWeeks: number;
  recoveryWeeks: number;
  administration: boolean;
  /** Lifetime rescue contribution; prevents repeated bailouts after recovery. */
  ownerRescue?: number;
  /** Season of the last sporting sanction; never stack on repeated ticks. */
  sanctionedYear?: number;
}

/** Gameplay-only administration: severe overdraft for 13 equivalent weeks,
 * lifted after eight equivalent weeks with nonnegative cash.
 * No legal insolvency finding or debt cancellation.
 */
export function reviewFinancialDistress(c: Club, weeks: number, weeklyCosts: number) {
  if (!Number.isFinite(weeks) || weeks <= 0 || !Number.isFinite(weeklyCosts) || weeklyCosts < 0) return;
  const severe = c.balance < -Math.max(1_000_000, 4 * weeklyCosts);
  if (!c.financialDistress && !severe) return;
  const d = c.financialDistress ??= { deficitWeeks: 0, recoveryWeeks: 0, administration: false };
  if (!d.administration) {
    d.deficitWeeks = severe ? d.deficitWeeks + weeks : 0;
    if (d.deficitWeeks >= 13 - 1e-9) { d.administration = true; d.recoveryWeeks = 0; }
  } else {
    d.recoveryWeeks = c.balance >= 0 ? d.recoveryWeeks + weeks : 0;
    if (d.recoveryWeeks >= 8 - 1e-9) {
      d.administration = false; d.deficitWeeks = 0; d.recoveryWeeks = 0;
    }
  }
  if (d.administration) c.transferBudget = 0;
}
export const inAdministration = (c: Club | undefined) => !!c?.financialDistress?.administration;

/** A single emergency equity contribution, capped by reputation and the
 * current overdraft. It cannot create positive cash or transfer spending.
 */
export function ownerRescueOffer(c: Club): number {
  if (!inAdministration(c) || c.financialDistress?.ownerRescue || !Number.isFinite(c.balance) || c.balance >= 0) return 0;
  return Math.max(0, Math.floor(Math.min(-c.balance, ownershipOf(c).available, 25_000_000)));
}
export function acceptOwnerRescue(c: Club): number {
  const amount = ownerRescueOffer(c);
  if (!amount || !c.financialDistress) return 0;
  const paid = contributeOwnerFunds(c, amount);
  if (!paid) return 0;
  c.transferBudget = 0;
  c.financialDistress.ownerRescue = paid;
  return paid;
}
export function requestOwnerRescue(s: GameState): number {
  const c = s.clubs[s.userClubId];
  const amount = acceptOwnerRescue(c);
  if (amount) {
    s.ledger.income.ownerRescue = (s.ledger.income.ownerRescue ?? 0) + amount;
    s.ledger.balanceHistory.push(c.balance);
  }
  return amount;
}

export const ADMINISTRATION_POINTS = 6;
/** Apply once per club per season, only on entry into administration. */
export function sanctionAdministration(s: GameState, c: Club, wasInAdministration: boolean): boolean {
  const d = c.financialDistress;
  if (wasInAdministration || !d?.administration || !c.league || d.sanctionedYear === s.year) return false;
  d.sanctionedYear = s.year;
  return true;
}

import { isHuman } from './humans';
import type { Club, GameState } from './types';
import { reportedDebtFor } from '../data/real/debt';

export interface InheritedDebt { opening: number; remaining: number; annualRate: number; annualPrincipal: number; restructured?: boolean; nextDueOn?: string }
// Fixed gameplay conversion, not a live exchange quote. Net debt is a proxy, not gross principal.
export const GBP_TO_EUR_DEBT = 1.17;
export function initializeInheritedDebt(s: GameState) {
  if (s.world.source !== 'real') return;
  for (const c of Object.values(s.clubs)) {
    const reports = reportedDebtFor(c.id, s.world.source);
    if (!reports?.length || c.inheritedDebt) continue;
    // Madrid's stadium measure is kept separate from net debt; do not add incompatible measures.
    const report = c.id === 'esp-realmadrid' ? reports[1] : reports[0];
    // An issuance amount is historical context, not an outstanding balance.
    if (c.id === 'ita-inter') continue;
    if (!report || report.asOf > `${s.year}-08-01`) continue;
    const opening = Math.round(report.amount * (report.currency === 'GBP' ? GBP_TO_EUR_DEBT : 1));
    // Provisional long-term refinancing assumption, not actual contract terms.
    c.inheritedDebt = { opening, remaining: opening, annualRate: 0.04, annualPrincipal: Math.round(opening / 30) };
  }
}
export function inheritedDebtWeekly(c: Club) {
  const d = c.inheritedDebt;
  return d ? (Math.min(d.remaining, d.annualPrincipal) + d.remaining * d.annualRate) / 52 : 0;
}
export function serviceInheritedDebt(c: Club, weeks: number) {
  const d = c.inheritedDebt;
  if (!d || d.remaining <= 0 || weeks <= 0) return 0;
  const interest = Math.round(d.remaining * d.annualRate * weeks / 52);
  const principal = Math.min(d.remaining, Math.round(d.annualPrincipal * weeks / 52));
  d.remaining -= principal;
  const payment = principal + interest;
  c.balance -= payment;
  return payment;
}

/** Voluntary principal-only payment; never borrow or spend unavailable cash. */
export function repayInheritedDebt(s: GameState, amount: number): boolean {
  const c = s.clubs[s.userClubId], d = c.inheritedDebt;
  if (!d || !Number.isFinite(amount) || !Number.isInteger(amount) || amount <= 0 || amount > d.remaining || amount > c.balance) return false;
  d.remaining -= amount;
  c.balance -= amount;
  c.transferBudget = Math.max(0, Math.min(c.transferBudget, c.balance - 8 * inheritedDebtWeekly(c)));
  s.ledger.expenses.debtPrincipal = (s.ledger.expenses.debtPrincipal ?? 0) + amount;
  s.ledger.balanceHistory.push(c.balance);
  return true;
}

/** One-time hardship restructuring: capitalize a 1% fee, raise the interest
 * rate by 0.5 percentage points and extend the remaining principal schedule
 * by ten years. Only offer it when it actually reduces weekly service.
 */
export function restructuringOffer(c: Club) {
  const d = c.inheritedDebt;
  if (!d || d.restructured || d.remaining <= 0 || d.annualPrincipal <= 0 || c.balance >= 0) return undefined;
  const fee = Math.ceil(d.remaining * 0.01);
  const remaining = d.remaining + fee;
  const annualRate = d.annualRate + 0.005;
  const years = Math.ceil(d.remaining / d.annualPrincipal) + 10;
  const annualPrincipal = Math.ceil(remaining / years);
  const weekly = (Math.min(remaining, annualPrincipal) + remaining * annualRate) / 52;
  if (weekly >= inheritedDebtWeekly(c)) return undefined;
  return { fee, remaining, annualRate, annualPrincipal, years, weekly };
}
export function restructureInheritedDebt(s: GameState): boolean {
  return restructureClubDebt(s.clubs[s.userClubId]);
}
function restructureClubDebt(c: Club): boolean {
  const offer = restructuringOffer(c);
  if (!offer || !c.inheritedDebt) return false;
  Object.assign(c.inheritedDebt, { remaining: offer.remaining, annualRate: offer.annualRate, annualPrincipal: offer.annualPrincipal, restructured: true });
  // Refinancing is not new cash and cannot replenish the transfer budget.
  c.transferBudget = Math.max(0, Math.min(c.transferBudget, c.balance - 8 * inheritedDebtWeekly(c)));
  return true;
}

/** Annual AI decision after prize income, before budgets are set. Retain a full
 * 26 weeks of operating costs and servicing, plus outstanding transfer
 * obligations and a reputation-based liquidity floor. Spend only 25% of
 * surplus, capped at 10% of outstanding principal per season.
 */
export function manageAIInheritedDebt(s: GameState, c: Club, weeklyOperatingCosts: number): { restructured: boolean; repaid: number } {
  const none = { restructured: false, repaid: 0 };
  if (isHuman(s, c.id) || !c.inheritedDebt || c.inheritedDebt.remaining <= 0 || !Number.isFinite(weeklyOperatingCosts) || weeklyOperatingCosts < 0) return none;
  if (c.balance < 0) return { restructured: restructureClubDebt(c), repaid: 0 };
  const committed = (s.installments ?? []).filter(i => i.clubId === c.id).reduce((sum, i) => sum + Math.max(0, i.remaining), 0);
  const reserve = Math.max(c.reputation ** 2 * 5000, 26 * (weeklyOperatingCosts + inheritedDebtWeekly(c))) + committed;
  const surplus = Math.max(0, c.balance - reserve);
  const d = c.inheritedDebt;
  const repaid = Math.floor(Math.min(surplus * 0.25, d.remaining * 0.1));
  if (repaid <= 0) return none;
  d.remaining -= repaid;
  c.balance -= repaid;
  c.transferBudget = Math.max(0, Math.min(c.transferBudget, c.balance - reserve));
  return { restructured: false, repaid };
}

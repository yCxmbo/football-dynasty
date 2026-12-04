import type { Club, Ledger } from './types';

export type OwnershipKind = 'private' | 'consortium' | 'member' | 'investment' | 'public' | 'sovereign' | 'memberControlled';
export interface Ownership {
  kind: OwnershipKind;
  /** Simulated available funding, not personal net worth or club cash. */
  available: number;
  contributed: number;
  takeoverYear?: number;
  /** Purchase consideration paid to former owners, never club revenue. */
  acquisitionPrice?: number;
  acquisitionCapital?: number;
  strategy?: 'ambitious' | 'cost';
  lastInvestmentYear?: number;
  dividends?: number;
  lastDividendYear?: number;
}
export const OWNERSHIP_LABELS: Record<OwnershipKind, string> = {
  private: 'Private owner', consortium: 'Ownership consortium', member: 'Member-owned club', investment: 'Investment group', public: 'Publicly traded company', sovereign: 'Sovereign investment fund', memberControlled: 'Member-controlled company',
};
const FACTORS: Record<OwnershipKind, number> = { private: 3000, consortium: 2000, member: 800, investment: 5000, public: 3500, sovereign: 8000, memberControlled: 1200 };
/** Explicit simulation defaults, not assertions about actual club ownership. */
export function makeOwnership(kind: OwnershipKind, reputation: number): Ownership {
  return { kind, available: Math.min(50_000_000, Math.round(Math.max(0,reputation) ** 2 * FACTORS[kind])), contributed: 0 };
}
export const protectedOwnership = (kind: OwnershipKind) => kind === 'member' || kind === 'memberControlled';
export const validOwnershipKind = (kind: unknown): kind is OwnershipKind => typeof kind === 'string' && Object.prototype.hasOwnProperty.call(FACTORS, kind);
export function defaultOwnership(c: Club): Ownership {
  // Keep legacy rescue capacity for existing saves; vary fictional clubs only
  // through explicit profiles rather than inventing real-world ownership facts.
  return makeOwnership('private', c.reputation);
}
export const ownershipOf = (c: Club): Ownership => c.ownership ?? defaultOwnership(c);
export function contributeOwnerFunds(c: Club, requested: number): number {
  if (!Number.isFinite(requested) || requested <= 0) return 0;
  const o = c.ownership ??= defaultOwnership(c);
  const amount = Math.max(0, Math.floor(Math.min(requested, o.available)));
  o.available -= amount;
  o.contributed += amount;
  c.balance += amount;
  return amount;
}

/** Annual support for established ownership profiles only. Preserve most of remaining capital and fund liquidity rather than transfer allowances.
 * No automatic replenishment of the owner's funds. */
export function annualOwnerInvestment(c: Club, year: number, weeklyCosts: number): number {
  const o = c.ownership;
  if (!o || c.reserve || !c.league || o.strategy === 'cost' || o.takeoverYear === year || o.lastInvestmentYear === year || c.financialDistress?.administration || !Number.isFinite(weeklyCosts) || weeklyCosts <= 0) return 0;
  const rate = o.strategy === 'ambitious' ? 0.20 : o.kind === 'sovereign' || o.kind === 'investment' ? 0.15 : protectedOwnership(o.kind) ? 0.05 : 0.10;
  const gap = Math.max(0, weeklyCosts * 8 - c.balance);
  const amount = contributeOwnerFunds(c, Math.floor(Math.min(gap, o.available * rate, 10_000_000)));
  if (amount) o.lastInvestmentYear = year;
  return amount;
}

/** Keep financing inflows separate from the game's trading result.
 * Legacy ledger keys are retained for save compatibility. */
export function ownerFinancing(income: Ledger['income']) {
  return (income.ownerRescue ?? 0) + (income.ownerInvestment ?? 0);
}
export function incomeExcludingOwnerFunds(income: Ledger['income']) {
  return Object.entries(income).reduce((sum, [key, value]) => sum + (key === 'ownerRescue' || key === 'ownerInvestment' ? 0 : value ?? 0), 0);
}

/** Independent simulated bidder capital, not the incumbent owner's funding.
 * Purchase consideration is paid outside the club; remaining funds alone
 * can be contributed to club operations. All amounts are euros. */
export function acquisitionOffer(kind: OwnershipKind, reputation: number, equity: number, ambitious: boolean) {
  const limits: Record<OwnershipKind, number> = { private: 350_000_000, consortium: 200_000_000, investment: 1_500_000_000, public: 1_000_000_000, sovereign: 2_500_000_000, member: 0, memberControlled: 0 };
  const capital = Math.round(limits[kind] * Math.max(0,Math.min(100,reputation)) / 100);
  const price = Math.max(0,Math.round(equity * (ambitious ? 1.1 : 0.9)));
  if (!Number.isFinite(price) || !Number.isFinite(capital) || !capital || price > capital) return null;
  const profile = makeOwnership(kind,reputation);
  profile.available = Math.min(profile.available, capital-price);
  return { ...profile, acquisitionPrice: price, acquisitionCapital: capital };
}

/** Unrealized return on a recorded acquisition. No invented purchase basis for
 * original owners or legacy takeovers. Uncommitted capital is not invested. */
export function ownerInvestmentReturn(owner: Ownership | undefined, equity: number) {
  if (!owner || owner.acquisitionPrice === undefined || !Number.isFinite(owner.acquisitionPrice) || owner.acquisitionPrice < 0 || !Number.isFinite(owner.contributed) || owner.contributed < 0 || !Number.isFinite(equity) || equity < 0) return null;
  const purchasePrice = owner.acquisitionPrice;
  const contributions = owner.contributed;
  const invested = purchasePrice + contributions;
  if (!Number.isFinite(invested)) return null;
  const dividends = owner.dividends ?? 0;
  if (!Number.isFinite(dividends) || dividends < 0) return null;
  const gain = equity - invested;
  const totalGain = gain + dividends;
  return { purchasePrice, contributions, invested, equity, gain, dividends, totalGain, roi: invested > 0 ? totalGain / invested : null };
}

/** Conservative simulated distribution, not a legal dividend eligibility test.
 * Only acquired commercial owners, with a positive projected operating surplus,
 * no outstanding financial debt, and sufficient reserves after all commitments.
 * Distributions never replenish the owner's separate funding allowance. */
export function annualOwnerDividend(c: Club, year: number, weeklyIncome: number, weeklyCosts: number, commitments: number, bankDebt: number) {
  const o = c.ownership;
  if (!o || o.acquisitionPrice === undefined || protectedOwnership(o.kind) || c.reserve || !c.league ||
      c.financialDistress?.administration || o.takeoverYear === year || o.lastInvestmentYear === year || o.lastDividendYear === year ||
      (c.inheritedDebt?.remaining ?? 0) > 0 || bankDebt > 0 ||
      ![year,weeklyIncome,weeklyCosts,commitments,bankDebt,c.balance].every(Number.isFinite) ||
      weeklyCosts <= 0 || commitments < 0 || bankDebt < 0 || weeklyIncome <= weeklyCosts) return 0;
  const share = o.strategy === 'cost' ? 0.15 : o.strategy === 'ambitious' ? 0.05 : 0.10;
  const surplus = Math.max(0,c.balance - commitments - weeklyCosts*26);
  const amount = Math.floor(Math.min(surplus*share, (weeklyIncome-weeklyCosts)*52*share, 5_000_000));
  if (amount <= 0) return 0;
  c.balance -= amount;
  c.transferBudget = Math.max(0, Math.min(c.transferBudget,c.balance-commitments-weeklyCosts*26));
  o.dividends = (o.dividends ?? 0) + amount;
  o.lastDividendYear = year;
  return amount;
}

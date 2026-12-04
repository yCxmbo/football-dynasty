import type { Club } from './types';

export function aiOwnerPolicy(c: Club) {
  const o = c.ownership;
  if (o?.strategy === 'cost') return { reserveWeeks: 20, spendingShare: 0.25, wageShare: 0.75, saleReinvestment: 0.2 };
  if (o?.strategy === 'ambitious') return { reserveWeeks: 8, spendingShare: 0.5, wageShare: 0.9, saleReinvestment: 0.5 };
  if (o?.kind === 'member' || o?.kind === 'memberControlled') return { reserveWeeks: 12, spendingShare: 0.35, wageShare: 0.8, saleReinvestment: 0.35 };
  if (o?.kind === 'public' || o?.kind === 'investment') return { reserveWeeks: 16, spendingShare: 0.35, wageShare: 0.8, saleReinvestment: 0.35 };
  return { reserveWeeks: 8, spendingShare: 0.5, wageShare: 0.85, saleReinvestment: 0.5 };
}

/** Budget targets only: never reduce wages already promised by contract. */
export function applyAIOwnerBudget(c: Club, weeklyIncome: number, weeklyNonWageCosts: number, weeklyCosts: number, committed: number, leagueCostLimit: number) {
  if (!c.ownership || ![weeklyIncome,weeklyNonWageCosts,weeklyCosts,committed,leagueCostLimit].every(Number.isFinite)) return;
  const p = aiOwnerPolicy(c);
  const wageCeiling = Math.max(0, Math.min((weeklyIncome-weeklyNonWageCosts)*p.wageShare, weeklyIncome*leagueCostLimit));
  c.wageBudget = Math.min(c.wageBudget, Math.floor(wageCeiling/1000)*1000);
  const cashAllowance = Math.max(0,c.balance-Math.max(0,committed)-Math.max(0,weeklyCosts)*p.reserveWeeks)*p.spendingShare;
  c.transferBudget = c.financialDistress?.administration ? 0 : Math.max(0,Math.min(c.transferBudget,Math.floor(cashAllowance)));
}

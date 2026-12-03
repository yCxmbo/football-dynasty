import type { GameState } from './types';
import { wageBillOf } from './index';

export function economySnapshot(s: GameState) {
  const clubs = Object.values(s.clubs).filter(c => !!c.league);
  const balances = clubs.map(c => c.balance).sort((a, b) => a - b);
  const count = clubs.length;
  const totalCash = balances.reduce((a, b) => a + b, 0);
  const totalOverdraft = balances.reduce((a, b) => a + Math.max(0, -b), 0);
  const byDivision = new Map<number, { clubs: number; cash: number; indebted: number }>();
  for (const c of clubs) {
    const group = byDivision.get(c.division) ?? { clubs: 0, cash: 0, indebted: 0 };
    group.clubs++;
    group.cash += c.balance;
    if (c.balance < 0) group.indebted++;
    byDivision.set(c.division, group);
  }
  return {
    year: s.year, clubs: count, totalCash, totalOverdraft,
    medianCash: count ? (balances[Math.floor((count - 1) / 2)] + balances[Math.floor(count / 2)]) / 2 : 0,
    poorestCash: balances[0] ?? 0, richestCash: balances[count - 1] ?? 0,
    indebtedClubs: balances.filter(b => b < 0).length,
    annualPayroll: clubs.reduce((sum, c) => sum + 52 * wageBillOf(s, c.id), 0),
    transferBudgets: clubs.reduce((sum, c) => sum + c.transferBudget, 0),
    outstandingInstallments: (s.installments ?? []).reduce((sum, i) => sum + i.remaining, 0),
    byDivision: Object.fromEntries(byDivision),
  };
}

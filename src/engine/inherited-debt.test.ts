import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { realWorld } from '../data/real';
import { initializeInheritedDebt, inheritedDebtWeekly, serviceInheritedDebt, repayInheritedDebt } from './inherited-debt';

describe('inherited club financing', () => {
  it('starts real-world debt without injecting cash and keeps fictional clubs unchanged', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    expect(s.clubs.ash.inheritedDebt).toBeUndefined();
    const real = newGame({ seed: 21, userClubId: 'eng-manutd', managerName: 'T', currency: 'EUR', world: realWorld(), source: 'real' });
    const c = real.clubs['eng-manutd'];
    expect(c.inheritedDebt?.remaining).toBe(806_130_000);
    const before = c.balance;
    expect(serviceInheritedDebt(c, 1)).toBeGreaterThan(0);
    expect(c.balance).toBeLessThan(before);
    const remaining = c.inheritedDebt!.remaining;
    initializeInheritedDebt(real);
    expect(c.inheritedDebt!.remaining).toBe(remaining);
  });
  it('records voluntary principal repayments and rejects invalid or unfunded payments', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = s.clubs.ash;
    c.balance = 100_000; c.transferBudget = 100_000;
    c.inheritedDebt = { opening: 200_000, remaining: 200_000, annualRate: 0.04, annualPrincipal: 10_000 };
    for (const amount of [0, -1, NaN, Infinity, 100001, 0.5]) expect(repayInheritedDebt(s, amount)).toBe(false);
    expect(c.balance).toBe(100_000);
    expect(repayInheritedDebt(s, 40_000)).toBe(true);
    expect(c.balance).toBe(60_000);
    expect(c.inheritedDebt.remaining).toBe(160_000);
    expect(s.ledger.expenses.debtPrincipal).toBe(40_000);
    expect(c.transferBudget).toBeLessThanOrEqual(c.balance);
    expect(s.ledger.balanceHistory[s.ledger.balanceHistory.length - 1]).toBe(c.balance);
  });
  it('reduces principal and charges interest, without charging after payoff', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = s.clubs.ash;
    c.balance = 1_000_000;
    c.inheritedDebt = { opening: 520_000, remaining: 520_000, annualRate: 0.04, annualPrincipal: 52_000 };
    expect(inheritedDebtWeekly(c)).toBe(1400);
    expect(serviceInheritedDebt(c, 1)).toBe(1400);
    expect(c.balance).toBe(998600);
    expect(c.inheritedDebt.remaining).toBe(519000);
    c.inheritedDebt.remaining = 500;
    expect(serviceInheritedDebt(c, 1)).toBe(500);
    expect(serviceInheritedDebt(c, 1)).toBe(0);
  });
});

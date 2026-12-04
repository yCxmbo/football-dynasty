import { describe, expect, it } from 'vitest';
import { newGame, addManager } from './game';
import { realWorld } from '../data/real';
import { initializeInheritedDebt, inheritedDebtWeekly, serviceInheritedDebt, repayInheritedDebt, restructuringOffer, restructureInheritedDebt, manageAIInheritedDebt } from './inherited-debt';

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
  it('allows one hardship restructuring without injecting cash or forgiving principal', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = s.clubs.ash;
    c.inheritedDebt = { opening: 300_000_000, remaining: 300_000_000, annualRate: 0.04, annualPrincipal: 10_000_000 };
    c.balance = 100;
    expect(restructuringOffer(c)).toBeUndefined();
    expect(restructureInheritedDebt(s)).toBe(false);
    c.balance = -1_000_000; c.transferBudget = 5_000_000;
    const weekly = inheritedDebtWeekly(c);
    const offer = restructuringOffer(c)!;
    expect(offer.fee).toBe(3_000_000);
    expect(offer.years).toBe(40);
    expect(offer.weekly).toBeLessThan(weekly);
    expect(restructureInheritedDebt(s)).toBe(true);
    expect(c.balance).toBe(-1_000_000);
    expect(c.transferBudget).toBe(0);
    expect(c.inheritedDebt.remaining).toBe(303_000_000);
    expect(c.inheritedDebt.annualRate).toBeCloseTo(0.045);
    expect(inheritedDebtWeekly(c)).toBeCloseTo(offer.weekly);
    expect(restructuringOffer(c)).toBeUndefined();
    expect(restructureInheritedDebt(s)).toBe(false);
  });
  it('AI pays down principal only from surplus while retaining operating reserves', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = Object.values(s.clubs).find(x => x.id !== s.userClubId && !!x.league)!;
    c.reputation = 50;
    c.inheritedDebt = { opening: 100_000_000, remaining: 100_000_000, annualRate: 0.04, annualPrincipal: 3_000_000 };
    c.balance = 20_000_000;
    expect(manageAIInheritedDebt(s, c, 1_000_000).repaid).toBe(0);
    c.balance = 100_000_000;
    const result = manageAIInheritedDebt(s, c, 1_000_000);
    expect(result.repaid).toBe(10_000_000);
    expect(c.balance).toBe(90_000_000);
    expect(c.inheritedDebt.remaining).toBe(90_000_000);
    c.balance = -1_000_000;
    expect(manageAIInheritedDebt(s, c, 1_000_000).restructured).toBe(true);
    expect(c.balance).toBe(-1_000_000);
    expect(manageAIInheritedDebt(s, c, 1_000_000).restructured).toBe(false);
  });
  it('never makes discretionary debt decisions for either human manager', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const other = Object.values(s.clubs).find(x => x.id !== s.userClubId && !!x.league)!;
    addManager(s, other.id, 'Ben');
    for (const c of [s.clubs.ash, other]) {
      c.inheritedDebt = { opening: 100_000_000, remaining: 100_000_000, annualRate: 0.04, annualPrincipal: 3_000_000 };
      c.balance = -1_000_000;
      expect(manageAIInheritedDebt(s, c, 1_000_000)).toEqual({ restructured: false, repaid: 0 });
      c.balance = 100_000_000;
      expect(manageAIInheritedDebt(s, c, 1_000_000).repaid).toBe(0);
      expect(c.inheritedDebt.remaining).toBe(100_000_000);
    }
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

import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { makeOwnership, ownershipOf, contributeOwnerFunds } from './ownership';
import { reviewFinancialDistress, ownerRescueOffer, requestOwnerRescue } from './distress';

describe('club ownership', () => {
  it('separates simulated ownership capacity from club cash and caps contributions', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = s.clubs.ash;
    const cash = c.balance;
    c.ownership = makeOwnership('member', 50);
    expect(c.ownership.available).toBe(2_000_000);
    expect(makeOwnership('investment', 50).available).toBe(12_500_000);
    expect(c.balance).toBe(cash);
    expect(contributeOwnerFunds(c, Infinity)).toBe(0);
    expect(contributeOwnerFunds(c, 3_000_000)).toBe(2_000_000);
    expect(c.balance).toBe(cash + 2_000_000);
    expect(c.ownership.available).toBe(0);
    expect(c.ownership.contributed).toBe(2_000_000);
    expect(contributeOwnerFunds(c, 1)).toBe(0);
  });
  it('uses explicit owner capacity for rescue without replenishing budgets', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = s.clubs.ash;
    c.balance = -10_000_000;
    c.ownership = makeOwnership('member', 50);
    reviewFinancialDistress(c, 13, 1_000_000);
    expect(ownerRescueOffer(c)).toBe(2_000_000);
    expect(requestOwnerRescue(s)).toBe(2_000_000);
    expect(c.balance).toBe(-8_000_000);
    expect(ownershipOf(c).available).toBe(0);
    expect(c.transferBudget).toBe(0);
    expect(s.ledger.income.ownerRescue).toBe(2_000_000);
  });
});

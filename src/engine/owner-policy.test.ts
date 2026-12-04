import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { makeOwnership } from './ownership';
import { aiOwnerPolicy, applyAIOwnerBudget } from './owner-policy';
import { spendable } from './market';

describe('AI ownership financial policy', () => {
  it('limits cost-cutting clubs more than ambitious clubs without changing cash', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = Object.values(s.clubs).find(c => c.league && !c.reserve && c.id !== s.userClubId)!;
    c.balance = 100_000_000;
    c.transferBudget = 100_000_000;
    c.wageBudget = 2_000_000;
    c.ownership = { ...makeOwnership('investment',50), strategy:'cost' };
    applyAIOwnerBudget(c,2_000_000,500_000,1_000_000,10_000_000,0.9);
    expect(c.transferBudget).toBe(17_500_000);
    expect(c.wageBudget).toBe(1_125_000);
    expect(c.balance).toBe(100_000_000);
    expect(aiOwnerPolicy(c).saleReinvestment).toBe(0.2);
    const tight = spendable(s,c.id);
    c.ownership.strategy = 'ambitious';
    c.transferBudget = 100_000_000;
    c.wageBudget = 2_000_000;
    applyAIOwnerBudget(c,2_000_000,500_000,1_000_000,10_000_000,0.6);
    expect(c.transferBudget).toBe(41_000_000);
    expect(c.wageBudget).toBe(1_200_000);
    expect(spendable(s,c.id)).toBeGreaterThanOrEqual(tight);
  });
  it('keeps legacy profiles unchanged and blocks administration spending', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = s.clubs.ash;
    delete c.ownership;
    const before = c.transferBudget;
    applyAIOwnerBudget(c,0,0,0,0,0.9);
    expect(c.transferBudget).toBe(before);
    c.ownership = makeOwnership('member',50);
    expect(aiOwnerPolicy(c).reserveWeeks).toBe(12);
    c.financialDistress = { administration:true, deficitWeeks:13, recoveryWeeks:0 };
    applyAIOwnerBudget(c,1_000_000,100_000,200_000,0,0.9);
    expect(c.transferBudget).toBe(0);
    expect(spendable(s,c.id)).toBe(0);
  });
});

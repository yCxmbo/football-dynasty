import { describe, expect, it } from 'vitest';
import { newGame, firstTeam } from './game';
import { recoverAIClub, recoveryCandidates } from './financial-recovery';
import { reviewFinancialDistress } from './distress';

describe('AI financial recovery', () => {
  it('protects small squads, loaned players and human clubs', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const squad = firstTeam(s, 'ash');
    expect(recoveryCandidates(squad.slice(0, 18))).toEqual([]);
    const c = s.clubs.ash;
    c.balance = -50_000_000;
    reviewFinancialDistress(c, 13, 1_000_000);
    expect(recoverAIClub(s, c.id)).toBe(false);
    expect(c.balance).toBe(-50_000_000);
  });
  it('sells only eligible players to funded AI buyers and retains proceeds as cash', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const seller = Object.values(s.clubs).find(c => c.id !== s.userClubId && c.league && recoveryCandidates(firstTeam(s,c.id)).length > 1)!;
    const buyer = Object.values(s.clubs).find(c => c.id !== s.userClubId && c.id !== seller.id && c.league)!;
    for (const c of Object.values(s.clubs)) c.transferBudget = 0;
    buyer.balance = 1_000_000_000; buyer.transferBudget = 500_000_000;
    seller.balance = -500_000_000;
    reviewFinancialDistress(seller, 13, 1_000_000);
    const before = firstTeam(s,seller.id).length;
    expect(recoverAIClub(s,seller.id)).toBe(true);
    const after = firstTeam(s,seller.id).length;
    expect(after).toBeLessThan(before);
    expect(after).toBeGreaterThanOrEqual(Math.max(18,before-2));
    expect(seller.balance).toBeGreaterThan(-500_000_000);
    expect(buyer.balance).toBeLessThan(1_000_000_000);
    expect(seller.transferBudget).toBe(0);
    expect(buyer.balance + seller.balance).toBe(500_000_000);
  });
});

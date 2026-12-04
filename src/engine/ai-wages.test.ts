import { describe, expect, it } from 'vitest';
import { newGame, firstTeam } from './game';
import { wageBillOf } from './index';
import { aiCanCommitWage, aiRenewalYears } from './ai-wages';
import { reviewFinancialDistress } from './distress';

describe('AI wage management', () => {
  it('assesses net replacement wages and blocks unaffordable or distressed commitments', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = Object.values(s.clubs).find(c => c.id !== s.userClubId && !!c.league)!;
    c.balance = 100_000_000;
    c.wageBudget = wageBillOf(s, c.id) + 10_000;
    expect(aiCanCommitWage(s, c.id, 10_000)).toBe(true);
    expect(aiCanCommitWage(s, c.id, 10_001)).toBe(false);
    expect(aiCanCommitWage(s, c.id, 20_000, 10_000)).toBe(true);
    expect(aiCanCommitWage(s, c.id, NaN)).toBe(false);
    c.balance = -10_000_000;
    expect(aiCanCommitWage(s, c.id, 1)).toBe(false);
    reviewFinancialDistress(c, 13, 1_000_000);
    c.balance = 100_000_000;
    expect(aiCanCommitWage(s, c.id, 1)).toBe(false);
  });
  it('keeps essential expiring contracts on short terms without unilateral wage cuts', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = Object.values(s.clubs).find(c => c.id !== s.userClubId && !!c.league)!;
    const p = firstTeam(s, c.id)[0];
    p.age = 25;
    c.balance = 100_000_000; c.wageBudget = wageBillOf(s,c.id) + 10_000;
    expect(aiRenewalYears(s,p,1)).toBe(3);
    const wage = p.wage;
    c.balance = -10_000_000;
    expect(aiRenewalYears(s,p,1)).toBe(1);
    expect(aiRenewalYears(s,p,17)).toBe(0);
    expect(p.wage).toBe(wage);
    expect(aiRenewalYears(s,firstTeam(s,'ash')[0],1)).toBe(0);
  });
});

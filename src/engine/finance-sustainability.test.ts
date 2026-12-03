import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { sustainableTransferBudget, seasonFinances } from './finance';
import { leagueTableOf } from './competitions';

describe('sustainable transfer budgets', () => {
  it('protects operating reserves and near-term repayments', () => {
    expect(sustainableTransferBudget(5_000_000, 6_000_000, 250_000, 500_000)).toBe(3_500_000);
    expect(sustainableTransferBudget(1_000_000, 6_000_000, 250_000)).toBe(1_000_000);
    expect(sustainableTransferBudget(1_000_000, 2_000_000, 250_000)).toBe(0);
    expect(sustainableTransferBudget(1_000_000, -1_000_000, 250_000)).toBe(0);
    expect(sustainableTransferBudget(1_000_000, 2_049_999, 250_000)).toBe(0);
  });
  it('does not issue fresh discretionary spending to a deeply indebted club at settlement', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = s.clubs.ash;
    c.balance = -1_000_000_000;
    const league = c.league!;
    const summary = seasonFinances(s, { [league]: leagueTableOf(s, league) });
    expect(c.balance).toBeLessThan(0);
    expect(c.transferBudget).toBe(0);
    expect(summary.ash.transferBudget).toBe(0);
  });
});

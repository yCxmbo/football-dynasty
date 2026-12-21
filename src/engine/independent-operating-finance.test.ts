import { describe, expect, it } from 'vitest';
import { newGame, advanceDay, today } from './game';
import { dailyOperatingFinance, financeWeek } from './finance';
import { withSquadIndex } from './index';

const opts = { seed: 21, userClubId: 'ash', managerName: 'Finance', currency: 'EUR' as const, experimentalIndependentRollover: true };

describe('independent operating flows in the match calendar', () => {
  it('accrues wages and commercial income on the next calendar date', () => {
    const s = newGame(opts);
    const before = s.ledger.expenses.wages;
    advanceDay(s);
    expect(s.independentOperatingFinanceDate).toBe(today(s));
    expect(s.ledger.expenses.wages).toBeGreaterThan(before);
    const after = s.ledger.expenses.wages;
    expect(dailyOperatingFinance(s,today(s))).toBe(false);
    expect(s.ledger.expenses.wages).toBe(after);
  });
  it('keeps matchday broadcasts but does not book recurring flows twice', () => {
    const s = newGame(opts);
    withSquadIndex(s,()=> dailyOperatingFinance(s,today(s)));
    const before = structuredClone(s.ledger), league = s.clubs.ash.league!;
    financeWeek(s,new Set([league]),new Set(),{},new Set(),true);
    expect(s.ledger.income.tv).toBeGreaterThan(before.income.tv);
    expect(s.ledger.expenses.wages).toBe(before.expenses.wages);
    expect(s.ledger.income.sponsorship).toBe(before.income.sponsorship);
    expect(s.ledger.income.merchandise).toBe(before.income.merchandise);
    expect(s.ledger.expenses.facilities).toBe(before.expenses.facilities);
  });
});

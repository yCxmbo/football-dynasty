import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { divisionBudgetFactor, seasonFinances } from './finance';
import { leagueTableOf } from './competitions';

describe('destination division budgets', () => {
  it('bounds the discretionary allowance multiplier', () => {
    expect(divisionBudgetFactor(10, 10)).toBe(1);
    expect(divisionBudgetFactor(10, 40)).toBe(1.5);
    expect(divisionBudgetFactor(40, 10)).toBe(0.5);
    expect(divisionBudgetFactor(0, 10)).toBe(1);
  });
  it('uses the destination broadcasting market for future wage budgets', () => {
    const options = { seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' as const };
    const control = newGame(options), promoted = newGame(options);
    const from = promoted.world.leagues.find(l => l.id === promoted.clubs.ash.league)!;
    const to = promoted.world.leagues.find(l => l.id !== from.id)!;
    to.tv = 100_000_000;
    const a = seasonFinances(control, { [from.id]: leagueTableOf(control, from.id) });
    const b = seasonFinances(promoted, { [from.id]: leagueTableOf(promoted, from.id) }, { ash: { to: to.id, dir: 'promoted' } });
    expect(b.ash.wageBudget).toBeGreaterThan(a.ash.wageBudget);
  });
});

import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { spendable } from './market';
import { staffPerWeek, stadiumUpkeepPerWeek, wageBillOf } from './finance';
import { upkeepPerWeek } from './facilities';

describe('AI recruitment reserves', () => {
  it('protects operating cash and outstanding installments', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = s.clubs.bla;
    const reserve = Math.max(c.reputation ** 2 * 5000, 8 * (wageBillOf(s, c.id) + staffPerWeek(c) + stadiumUpkeepPerWeek(c) + upkeepPerWeek(s, c.id)));
    c.transferBudget = 10_000_000;
    c.balance = reserve + 4_000_000;
    s.installments = [];
    expect(spendable(s, c.id)).toBe(2_000_000);
    s.installments.push({ clubId: c.id, toClubId: 'ash', remaining: 2_000_000, perMatchday: 100_000 });
    expect(spendable(s, c.id)).toBe(1_000_000);
    c.transferBudget = 500_000;
    expect(spendable(s, c.id)).toBe(500_000);
    c.balance = -1;
    expect(spendable(s, c.id)).toBe(0);
  });
});

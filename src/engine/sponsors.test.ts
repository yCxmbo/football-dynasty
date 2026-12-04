import { describe, expect, it } from 'vitest';
import { newGame, playMatchday, totalMatchdays } from './game';
import { debt, loanLimit, offers, repayEarly, signDeal, sponsorshipWeek, stadiumName, takeLoan, totalDebt } from './sponsors';

describe('sponsors and loans', () => {
  it('deals replace the flat rate, naming rights rename the ground; offers are stable', () => {
    const s = newGame({ seed: 6, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    expect(sponsorshipWeek(s, 123)).toBe(123);
    const o = offers(s);
    expect(o.map((x) => x.id)).toEqual(offers(s).map((x) => x.id));
    expect(new Set(o.map((x) => x.kind)).size).toBe(3);
    const shirt = o.find((x) => x.kind === 'shirt')!, naming = o.find((x) => x.kind === 'stadium')!;
    expect(signDeal(s, shirt.id)).toBeNull();
    expect(signDeal(s, naming.id)).toBeNull();
    expect(sponsorshipWeek(s, 123)).toBe(Math.round((shirt.perYear + naming.perYear) / 52 + 123 * (0.3 / 1.1)));
    expect(stadiumName(s)).toContain('Stadium');
    expect(offers(s).some((x) => x.kind === 'shirt')).toBe(false);
  });
  it('reduces new credit for inherited debt and overdrafts without changing bank-only balances', () => {
    const s = newGame({ seed: 6, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = s.clubs.ash;
    c.reputation = 50; c.balance = 0;
    expect(loanLimit(s)).toBe(30_000_000);
    c.inheritedDebt = { opening: 20_500_000, remaining: 20_500_000, annualRate: 0.04, annualPrincipal: 700_000 };
    expect(debt(s)).toBe(0);
    expect(totalDebt(s)).toBe(20_500_000);
    expect(loanLimit(s)).toBe(9_000_000);
    c.balance = -3_000_000;
    expect(loanLimit(s)).toBe(6_000_000);
    c.inheritedDebt.remaining = 40_000_000;
    expect(loanLimit(s)).toBe(0);
    expect(takeLoan(s, 1_000_000, 2)).not.toBeNull();
    expect(c.balance).toBe(-3_000_000);
    expect(takeLoan(s, NaN, 2)).not.toBeNull();
    expect(takeLoan(s, 1, 0)).not.toBeNull();
    expect(s.loans ?? []).toHaveLength(0);
  });
  it('a loan adds money now and is repaid over time; you can clear it early', () => {
    const s = newGame({ seed: 6, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const bal = s.clubs.ash.balance;
    expect(takeLoan(s, loanLimit(s) + 1e9, 2)).toMatch(/lend up to/);
    expect(takeLoan(s, 10_000_000, 2)).toBeNull();
    expect(s.clubs.ash.balance).toBe(bal + 10_000_000);
    const owed = debt(s);
    expect(owed).toBeGreaterThan(10_000_000);
    for (let i = 0; i < Math.min(15, totalMatchdays(s)); i++) playMatchday(s);
    expect(debt(s)).toBeLessThan(owed);
    s.clubs.ash.balance = 1e10;
    expect(repayEarly(s, s.loans![0].id)).toBeNull();
    expect(debt(s)).toBe(0);
  });
});

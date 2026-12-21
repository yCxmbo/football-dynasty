import { describe, expect, it } from 'vitest';
import { newGame, advanceDay, today } from './game';
import { cashFlowProjection, dailyFinancialDistress, financeWeek } from './finance';
import { withSquadIndex } from './index';

const opts = { seed: 21, userClubId: 'ash', managerName: 'Finance', currency: 'EUR' as const, experimentalIndependentRollover: true };

describe('daily financial distress', () => {
  it('advances on calendar days, persists the receipt and avoids matchday double counting', () => {
    const s = newGame(opts), c = s.clubs.ash;
    c.balance = -100_000_000;
    c.financialDistress = { deficitWeeks: 13 - 1/7, recoveryWeeks: 0, administration: false };
    advanceDay(s);
    expect(s.independentDistressDate).toBe(today(s));
    expect(c.financialDistress.administration).toBe(true);
    expect(c.transferBudget).toBe(0);
    expect(s.inbox.some(m => m.subject === 'Club enters financial administration')).toBe(true);
    const restored = structuredClone(s);
    expect(dailyFinancialDistress(restored,today(restored))).toBe(false);
    c.balance = 100_000_000;
    financeWeek(s,new Set([c.league!]),new Set(),{},new Set(),true);
    expect(c.financialDistress.recoveryWeeks).toBe(0);
    c.financialDistress.recoveryWeeks = 8 - 1/7;
    const date = new Date(Date.parse(today(s))+86400000).toISOString().slice(0,10);
    expect(withSquadIndex(s,()=>dailyFinancialDistress(s,date))).toBe(true);
    expect(c.financialDistress.administration).toBe(false);
  });
  it('projects capped repayments without changing balances, debt or installments', () => {
    const s = newGame(opts), c = s.clubs.ash;
    c.inheritedDebt = { opening: 5200, remaining: 5200, annualRate: 0, annualPrincipal: 5200 };
    s.installments.push({ clubId: c.id, perMatchday: 100, remaining: 250 });
    s.loans = [{ id: 'test', amount: 1000, left: 150, perWeek: 100, rate: 0, until: 2028 }];
    const before = structuredClone(s);
    const p = cashFlowProjection(s,c.id);
    expect(p.obligations).toBe(800);
    expect(p.projectedBalance).toBe(c.balance + 4*p.weeklyNet - 800);
    expect(s).toEqual(before);
  });
});

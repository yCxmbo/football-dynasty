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
    s.fixtures = [];
    const before = structuredClone(s);
    const p = cashFlowProjection(s,c.id);
    // Legacy obligations establish due dates on the next projected day,
    // so only three installments are due in the first four weeks.
    expect(p.obligations).toBe(700);
    expect(p.projectedBalance).toBe(c.balance + 4*p.weeklyNet - 700);
    expect(s).toEqual(before);
  });
  it('includes only due and known cash flows and reports the lowest cash before later receipts', () => {
    const s = newGame(opts), c = s.clubs.ash;
    const date = (n: number) => new Date(Date.parse(today(s))+n*86400000).toISOString().slice(0,10);
    const opp = Object.values(s.clubs).find(x => x.id !== c.id && x.league === c.league)!;
    const tv = s.world.leagues.find(l => l.id === c.league)!.tv;
    c.balance = 0;
    s.fixtures = [{ id:'forecast-away', comp:c.league!, date:date(20), matchday:s.matchday+1, homeId:opp.id, awayId:c.id, round:'Matchday 1' }];
    s.installments = [
      { clubId:c.id, remaining:1_000_000, perMatchday:1_000_000, nextDueOn:date(1) },
      { clubId:opp.id, toClubId:c.id, remaining:5_000_000, perMatchday:5_000_000, nextDueOn:date(21) },
      { clubId:c.id, remaining:9_000_000, perMatchday:9_000_000, nextDueOn:date(29) },
    ];
    s.loans = [];
    delete c.inheritedDebt;
    const before = structuredClone(s);
    const p = cashFlowProjection(s,c.id);
    expect(p.obligations).toBe(1_000_000);
    expect(p.incomingTransfers).toBe(5_000_000);
    expect(p.matchReceipts).toBe(tv);
    expect(p.days.find(d=>d.date===date(1))?.outgoing).toBe(1_000_000);
    expect(p.days.find(d=>d.date===date(20))?.matches).toBe(tv);
    expect(p.lowestBalance).toBeLessThan(0);
    expect(p.projectedBalance).toBe(4*p.weeklyNet + 4_000_000 + tv);
    expect(s).toEqual(before);
  });
});

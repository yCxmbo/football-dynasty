import { describe, expect, it } from 'vitest';
import { applyDailyOperatingFinance, dailyOperatingShare, type OperatingRates } from './daily-operating-finance';
import { addSecondManager, otherCtx } from './humans';
import type { GameState, Ledger } from './types';

const ledger = (): Ledger => ({ income: { gate: 0, tv: 0, sponsorship: 0, merchandise: 0, prize: 0, sales: 0 }, expenses: { wages: 0, staff: 0, transfers: 0 }, balanceHistory: [] });
const world = () => ({
  experimentalIndependentRollover: true, userClubId: 'a', managerName: 'A', ledger: ledger(),
  independentDomesticSeasons: { eng1: { year: 2026 }, bra1: { year: 2026 } }, clubs: {
    a: { id: 'a', league: 'eng1', balance: 10000 },
    b: { id: 'b', league: 'bra1', balance: 10000 },
    c: { id: 'c', balance: 10000 },
  }
} as unknown as GameState);
const rates: OperatingRates = { wages: 701, staff: 351, stadium: 71, sponsorship: 721, merchandise: 141 };
const days = (i: number) => new Date(Date.UTC(2026,6,1+i)).toISOString().slice(0,10);

describe('daily operating finance', () => {
  it('allocates every integer weekly total exactly over seven consecutive days', () => {
    for (const amount of [0,1,5,7,100,701,1000001]) {
      let sum = 0;
      for (let i=0;i<7;i++) sum += dailyOperatingShare(amount,days(i));
      expect(sum).toBe(amount);
    }
  });
  it('books recurring flows across different domestic calendars and isolates managed ledgers', () => {
    const s = world();
    addSecondManager(s,'b','B',{ ledger: ledger() });
    for (let i=0;i<7;i++) expect(applyDailyOperatingFinance(s,days(i),() => rates)).toBe(true);
    const delta = rates.sponsorship + rates.merchandise - rates.wages - rates.staff - rates.stadium;
    expect(s.clubs.a.balance).toBe(10000+delta);
    expect(s.clubs.b.balance).toBe(10000+delta);
    expect(s.clubs.c.balance).toBe(10000);
    expect(s.userClubId).toBe('a');
    expect(s.ledger.expenses.wages).toBe(rates.wages);
    expect(s.ledger.expenses.facilities).toBe(rates.stadium);
    expect(s.ledger.income.sponsorship).toBe(rates.sponsorship);
    expect(otherCtx(s,'b')?.ledger?.expenses.staff).toBe(rates.staff);
    expect(otherCtx(s,'b')?.ledger?.income.merchandise).toBe(rates.merchandise);
  });
  it('protects against repeats and backdating after save/reload without charging skipped history', () => {
    const s = world();
    expect(applyDailyOperatingFinance(s,days(0),() => rates)).toBe(true);
    const loaded = JSON.parse(JSON.stringify(s)) as GameState;
    expect(applyDailyOperatingFinance(loaded,days(0),() => rates)).toBe(false);
    expect(applyDailyOperatingFinance(loaded,days(-1),() => rates)).toBe(false);
    expect(loaded.clubs.a.balance).toBe(s.clubs.a.balance);
    expect(applyDailyOperatingFinance(loaded,days(20),() => rates)).toBe(true);
    expect(loaded.ledger.expenses.wages).toBe(dailyOperatingShare(rates.wages,days(0))+dailyOperatingShare(rates.wages,days(20)));
  });
  it('does not accrue in legacy mode or for invalid dates', () => {
    const s = world(); s.experimentalIndependentRollover = false;
    expect(applyDailyOperatingFinance(s,days(0),() => rates)).toBe(false);
    s.experimentalIndependentRollover = true;
    expect(applyDailyOperatingFinance(s,'2026-02-30',() => rates)).toBe(false);
    expect(s.clubs.a.balance).toBe(10000);
  });
});

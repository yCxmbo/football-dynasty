import { describe, expect, it } from 'vitest';
import type { GameState } from './types';
import { emptyLedger } from './finance';
import { closeIndependentFinancialLedgers } from './independent-financial-ledgers';
import { addSecondManager, otherCtx } from './humans';

function setup() {
  return {
    userClubId: 'a', managerName: 'A', year: 2026,
    world: { leagues: [{ id: 'l', country: 'x' }, { id: 'm', country: 'y' }] },
    independentDomesticSeasons: { l: { year: 2028, finalizedYear: 2028 }, m: { year: 2029 } },
    clubs: {
      a: { id: 'a', country: 'x', league: 'l', balance: 100, wageBudget: 20, transferBudget: 30 },
      b: { id: 'b', country: 'x', league: 'l', balance: 200, wageBudget: 40, transferBudget: 60 },
      c: { id: 'c', country: 'y', league: 'm', balance: 300, wageBudget: 60, transferBudget: 90 },
    },
    ledger: { ...emptyLedger(), income: { ...emptyLedger().income, prize: 50 } },
    installments: [{ clubId: 'a', remaining: 75 }],
  } as unknown as GameState;
}

describe('independent financial closing', () => {
  it('preserves historical books and obligations while resetting only closing accounts', () => {
    const s = setup();
    const other = emptyLedger();
    other.income.prize = 90;
    addSecondManager(s, 'c', 'C', { ledger: other });
    expect(closeIndependentFinancialLedgers(s, 'x', 2028)).toBe(true);
    const archive = s.independentFinancialArchive!.a[2028];
    expect(archive.ledger?.income.prize).toBe(50);
    expect(archive.outstandingInstallments).toBe(75);
    expect(s.independentFinancialArchive!.b[2028].ledger).toBeUndefined();
    expect(s.independentFinancialArchive!.c).toBeUndefined();
    expect(s.ledger.income.prize).toBe(0);
    expect(s.ledger.balanceHistory).toEqual([100]);
    expect(otherCtx(s, 'c')?.ledger?.income.prize).toBe(90);
    expect(s.installments[0].remaining).toBe(75);
    s.lastLedger!.income.prize = 0;
    expect(archive.ledger?.income.prize).toBe(50);
    const loaded = JSON.parse(JSON.stringify(s)) as GameState;
    expect(closeIndependentFinancialLedgers(loaded, 'x', 2028)).toBe(false);
    expect(loaded).toEqual(s);
  });
  it('rejects unfinished years and partial duplicate closing before writing', () => {
    const s = setup();
    expect(closeIndependentFinancialLedgers(s, 'y', 2029)).toBe(false);
    expect(s.independentFinancialArchive).toBeUndefined();
    s.independentFinancialArchive = { b: { 2028: { year: 2028, country: 'x', clubId: 'b', balance: 200, transferBudget: 60, wageBudget: 40, outstandingInstallments: 0 } } };
    const before = JSON.stringify(s);
    expect(closeIndependentFinancialLedgers(s, 'x', 2028)).toBe(false);
    expect(JSON.stringify(s)).toBe(before);
  });
});

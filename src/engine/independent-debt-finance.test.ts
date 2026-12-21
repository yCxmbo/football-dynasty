import { describe, expect, it } from 'vitest';
import { addManager, advanceDay, newGame, today } from './game';
import { dailyDebtFinance, financeWeek } from './finance';
import { payInstallments } from './transfers';
import { otherCtx } from './humans';

const opts = { seed: 21, userClubId:'ash', managerName:'Finance', currency:'EUR' as const, experimentalIndependentRollover:true };
const inherited = () => ({ opening: 520000, remaining:520000, annualRate:0.04, annualPrincipal:52000 });

describe('independent weekly financial obligations', () => {
  it('pays a final partial installment and credits the other manager only once', () => {
    const s = newGame(opts);
    addManager(s,'bla','Second');
    s.installments = [{ clubId:'ash', toClubId:'bla', perMatchday:100, remaining:150, budgetShare:0.6 }];
    const a = s.clubs.ash.balance, b = s.clubs.bla.balance, budget = s.clubs.bla.transferBudget;
    const expense = s.ledger.expenses.transfers, income = otherCtx(s,'bla')!.ledger!.income.sales;
    payInstallments(s,'2026-07-01');
    expect(s.installments[0].nextDueOn).toBe('2026-07-08');
    payInstallments(s,'2026-07-07');
    expect(s.installments[0].remaining).toBe(150);
    payInstallments(s,'2026-07-08');
    payInstallments(s,'2026-07-08');
    expect(s.installments[0].remaining).toBe(50);
    payInstallments(s,'2026-07-15');
    expect(s.installments).toHaveLength(0);
    expect(s.clubs.ash.balance).toBe(a-150);
    expect(s.clubs.bla.balance).toBe(b+150);
    expect(s.clubs.bla.transferBudget).toBe(budget+90);
    expect(s.ledger.expenses.transfers).toBe(expense+150);
    expect(otherCtx(s,'bla')!.ledger!.income.sales).toBe(income+150);
  });
  it('services bank and inherited debt on the due day, survives reload and skips matchday debt charges', () => {
    const s = newGame(opts);
    s.clubs.ash.inheritedDebt = inherited();
    s.clubs.bla.inheritedDebt = inherited();
    s.loans = [{ id:'bank', amount:1000, left:1000, perWeek:100, rate:0.05, until:s.year+1 }];
    expect(dailyDebtFinance(s,'2026-07-01')).toBe(true);
    expect(s.loans[0].left).toBe(1000);
    const old = structuredClone(s);
    expect(dailyDebtFinance(old,'2026-07-08')).toBe(true);
    expect(dailyDebtFinance(old,'2026-07-08')).toBe(false);
    expect(old.loans![0].left).toBe(900);
    expect(old.clubs.ash.inheritedDebt!.remaining).toBe(519000);
    expect(old.clubs.bla.inheritedDebt!.remaining).toBe(519000);
    expect(old.ledger.expenses.debtPrincipal).toBe(1000);
    expect(old.ledger.expenses.debtInterest).toBe(400);
    financeWeek(old,new Set([old.clubs.ash.league!]),new Set(),{},new Set(),true);
    expect(old.loans![0].left).toBe(900);
    expect(old.clubs.ash.inheritedDebt!.remaining).toBe(519000);
  });
  it('establishes dates through actual day simulation, leaving legacy mode unchanged', () => {
    const s = newGame(opts);
    s.installments = [{ clubId:'ash', perMatchday:100, remaining:500 }];
    advanceDay(s);
    expect(s.independentDebtFinanceDate).toBe(today(s));
    expect(s.installments[0].remaining).toBe(500);
    expect(s.installments[0].nextDueOn).toBeDefined();
    const legacy = newGame({ ...opts, experimentalIndependentRollover:false });
    expect(dailyDebtFinance(legacy,'2026-07-01')).toBe(false);
  });
});

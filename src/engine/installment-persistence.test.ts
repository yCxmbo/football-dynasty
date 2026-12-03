import { describe, expect, it } from 'vitest';
import { addManager, migrate, newGame, playMatchday } from './game';
import { moveTo } from './career';
import { otherCtx, swapTo } from './humans';
import { createRng } from './rng';
import { payInstallments } from './transfers';
import { compactJSON, expandJSON } from '../savecodec';

const game = () => newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });

describe('persistent club transfer obligations', () => {
  it('retains debt and receivables after a manager moves clubs and reloads', () => {
    let s = game();
    s.installments.push({ clubId: 'ash', toClubId: 'bla', remaining: 1000, perMatchday: 100 });
    moveTo(s, createRng(9), 'bla', 'moved');
    s = migrate(expandJSON(compactJSON(s)));
    expect(s.installments).toHaveLength(1);
    const a = s.clubs.ash.balance, b = s.clubs.bla.balance, income = s.ledger.income.sales;
    payInstallments(s);
    expect(s.clubs.ash.balance).toBe(a - 100);
    expect(s.clubs.bla.balance).toBe(b + 100);
    expect(s.ledger.income.sales).toBe(income + 100);
    expect(s.installments[0].remaining).toBe(900);
  });
  it('shares obligations between managers and processes both club ledgers exactly once per league week', () => {
    const s = game();
    addManager(s, 'bla', 'Second');
    s.installments.push({ clubId: 'ash', toClubId: 'bla', remaining: 1000, perMatchday: 100 });
    swapTo(s, 1);
    expect(s.installments).toHaveLength(1);
    swapTo(s, 0);
    const expense = s.ledger.expenses.transfers;
    const income = otherCtx(s, 'bla')!.ledger!.income.sales;
    for (let n = 0; n < 20 && s.installments[0].remaining === 1000; n++) playMatchday(s);
    expect(s.installments[0].remaining).toBe(900);
    expect(s.ledger.expenses.transfers).toBe(expense + 100);
    expect(otherCtx(s, 'bla')!.ledger!.income.sales).toBe(income + 100);
  });
  it('merges legacy inactive-manager installment arrays once, without duplicating them on reload', () => {
    const s = game();
    addManager(s, 'bla', 'Second');
    s.installments.push({ clubId: 'ash', remaining: 1000, perMatchday: 100 });
    otherCtx(s, 'bla')!.installments = [{ clubId: 'bla', remaining: 2000, perMatchday: 200 }];
    migrate(s);
    expect(s.installments).toHaveLength(2);
    expect(otherCtx(s, 'bla')!.installments).toBeUndefined();
    migrate(s);
    swapTo(s, 1);
    expect(s.installments).toHaveLength(2);
    payInstallments(s);
    expect(s.installments.map(i => i.remaining)).toEqual([900, 1800]);
  });
});

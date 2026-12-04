import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { reviewFinancialDistress, inAdministration } from './distress';
import { signingBlocked } from './rules';
import { loanLimit } from './sponsors';
import { spendable } from './market';

const game = () => newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
describe('financial administration', () => {
  it('requires sustained severe overdraft and sustained recovery', () => {
    const s = game(), c = s.clubs.ash;
    c.balance = -2_000_000;
    reviewFinancialDistress(c, 13, 1_000_000);
    expect(inAdministration(c)).toBe(false);
    c.balance = -5_000_000;
    reviewFinancialDistress(c, 12, 1_000_000);
    expect(inAdministration(c)).toBe(false);
    c.balance = 0;
    reviewFinancialDistress(c, 1, 1_000_000);
    c.balance = -5_000_000;
    reviewFinancialDistress(c, 13, 1_000_000);
    expect(inAdministration(c)).toBe(true);
    expect(c.transferBudget).toBe(0);
    expect(signingBlocked(s, 25)).toMatch(/financial administration/);
    expect(loanLimit(s)).toBe(0);
    c.balance = 50_000_000; c.transferBudget = 20_000_000;
    expect(spendable(s, c.id)).toBe(0);
    reviewFinancialDistress(c, 7, 1_000_000);
    expect(inAdministration(c)).toBe(true);
    c.balance = -1;
    reviewFinancialDistress(c, 1, 1_000_000);
    c.balance = 50_000_000;
    reviewFinancialDistress(c, 8, 1_000_000);
    expect(inAdministration(c)).toBe(false);
    expect(c.transferBudget).toBe(0);
  });
});

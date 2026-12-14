import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { takeOnLoan, returnLoans, lapseOptions, answerOption } from './loans';
import { primaryRegistrationWindow } from './season-profiles';

function setup() {
  const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
  const borrower = s.clubs[s.userClubId];
  const parent = Object.values(s.clubs).find(c => c.league && c.country !== borrower.country)!;
  const p = Object.values(s.players).find(p => p.clubId === parent.id && !p.loan)!;
  s.independentDomesticSeasons = { [borrower.league!]: { year: 2028, finalizedYear: 2028 } };
  takeOnLoan(s, p);
  return { s, p, borrower, parent };
}

describe('independent loan options', () => {
  it('uses current loan appearances for conditional purchases', () => {
    const { s, p, borrower } = setup();
    p.loan!.obligation = { apps: 5 };
    p.current.apps = p.loan!.at!.apps + 5;
    returnLoans(s, undefined, borrower.country);
    expect(p.loan).toBeUndefined();
    expect(p.clubId).toBe(borrower.id);
    expect(p.contractEnd).toBe(2032);
  });
  it('returns the player when the target is missed and keeps the option through its deadline', () => {
    const { s, p, borrower, parent } = setup();
    p.loan!.obligation = { apps: 99 };
    p.loan!.option = { fee: 1000 };
    returnLoans(s, undefined, borrower.country);
    expect(p.clubId).toBe(parent.id);
    expect(p.loan).toBeUndefined();
    const deadline = primaryRegistrationWindow(borrower.country, 2029).to;
    expect(s.loanOptions?.[0]?.deadline).toBe(deadline);
    s.today = deadline;
    lapseOptions(s);
    expect(s.loanOptions).toHaveLength(1);
    s.today = '2030-01-01';
    expect(answerOption(s, p.id, true)).toBe('The option has lapsed.');
    expect(p.clubId).toBe(parent.id);
  });
});

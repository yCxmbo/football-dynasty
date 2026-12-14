import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { takeOnLoan, returnLoans } from './loans';

describe('independent loan expiration', () => {
  it('returns a player only after the borrowing season ends, preserving parent contract', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const borrower = s.clubs[s.userClubId];
    const parent = Object.values(s.clubs).find(c => c.league && c.country !== borrower.country)!;
    const p = Object.values(s.players).find(p => p.clubId === parent.id && !p.loan)!;
    const end = p.contractEnd;
    s.independentDomesticSeasons = { [borrower.league!]: { year: 2028 } };
    takeOnLoan(s, p);
    expect(p.loan?.until).toBe(2028);
    returnLoans(s, undefined, borrower.country);
    expect(p.clubId).toBe(borrower.id);
    s.independentDomesticSeasons[borrower.league!].finalizedYear = 2028;
    returnLoans(s);
    expect(p.clubId).toBe(borrower.id);
    returnLoans(s, undefined, parent.country);
    expect(p.clubId).toBe(borrower.id);
    returnLoans(s, undefined, borrower.country);
    expect(p.clubId).toBe(parent.id);
    expect(p.contractEnd).toBe(end);
    expect(p.loan).toBeUndefined();
  });
  it('settles unconditional purchase once using the borrowing club year', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const borrower = s.clubs[s.userClubId];
    const parent = Object.values(s.clubs).find(c => c.league && c.country !== borrower.country)!;
    const p = Object.values(s.players).find(p => p.clubId === parent.id && !p.loan)!;
    s.independentDomesticSeasons = { [borrower.league!]: { year: 2028, finalizedYear: 2028 } };
    takeOnLoan(s, p);
    p.loan!.obligation = true;
    returnLoans(s, undefined, borrower.country);
    expect(p.loan).toBeUndefined();
    expect(p.clubId).toBe(borrower.id);
    expect(p.contractEnd).toBe(2032);
    const balance = borrower.balance;
    returnLoans(s, undefined, borrower.country);
    expect(borrower.balance).toBe(balance);
  });
});

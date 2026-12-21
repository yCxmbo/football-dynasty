import type { Player } from './types';

export const LOAN_WAGE_SHARES = [50,60,70,80,90,100] as const;

/** Old loans are fully paid by the borrower. Contract wages never change. */
export function loanBorrowerShare(p: Player): number {
  const percent = p.loan?.borrowerWagePercent;
  return typeof percent === 'number' && Number.isFinite(percent) ? Math.max(0,Math.min(100,percent)) : 100;
}
export function borrowerWage(wage: number, share: number): number {
  return Math.round(wage * share / 100);
}

/** Exact complementary allocation, so rounding never creates extra wages. */
export function loanWageSplit(p: Player): { borrower: number; parent: number } {
  if (!p.loan || p.loan.from === p.clubId) return { borrower:p.wage, parent:0 };
  const borrower = borrowerWage(p.wage,loanBorrowerShare(p));
  return { borrower, parent:p.wage-borrower };
}

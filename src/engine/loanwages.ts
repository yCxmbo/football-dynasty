/* Who pays a loanee's wage: the borrowing club pays its share (Loan.wageShare, all of it unless set), the club that owns
   him the rest. A club pays what its own pay structure allows: up to its top earner's wage and a fifth more. */
import type { Player } from './types';

/** The shares of his wage a borrowing club can be asked to pay. */
export const LOAN_SHARES = [1, 0.75, 0.5] as const;

/** The share a club can pay, in quarters and at least half: all of it if its top wage and a fifth more covers his. */
export function affordableShare(wage: number, topWage: number): number {
  if (wage <= 0 || topWage * 1.2 >= wage) return 1;
  return topWage * 1.2 >= wage * 0.75 ? 0.75 : 0.5;
}

/** What the club he plays for pays him a week (his wage, or the borrower's share of it). */
export const wageAtClub = (p: Player) => Math.round(p.wage * (p.loan?.wageShare ?? 1));

/** What the club that owns a loanee still pays him a week. */
export const wageAtOwner = (p: Player) => (p.loan ? p.wage - wageAtClub(p) : 0);

import type { Club, GameState } from './types';
import { asClub } from './humans';

const DAY = 86_400_000;
export interface OperatingRates {
  wages: number;
  staff: number;
  stadium: number;
  sponsorship: number;
  merchandise: number;
}

/** Allocate a weekly integer amount across seven UTC calendar days without
 * losing or gaining money to daily rounding. Variable rates apply prospectively. */
export function dailyOperatingShare(weekly: number, date: string): number {
  const time = Date.parse(date);
  if (!Number.isFinite(weekly) || !Number.isFinite(time)) return 0;
  const total = Math.max(0, Math.round(weekly));
  const weekday = ((Math.floor(time / DAY) % 7) + 7) % 7;
  return Math.round(total * (weekday + 1) / 7) - Math.round(total * weekday / 7);
}

/** Calendar receipt is independent of league slots and survives retries/saves.
 * Recurring operating entries are separated from match receipts and debt. */
export function applyDailyOperatingFinance(s: GameState, date: string, rates: (s: GameState, club: Club) => OperatingRates): boolean {
  const time = Date.parse(date);
  if (!s.experimentalIndependentRollover || !s.independentDomesticSeasons || !Number.isFinite(time) ||
      new Date(time).toISOString().slice(0,10) !== date || (s.independentOperatingFinanceDate ?? '') >= date) return false;
  const rows = Object.values(s.clubs).filter(c => c.league && s.independentDomesticSeasons?.[c.league]).map(c => {
    const r = asClub(s,c.id,() => rates(s,c));
    return { c, wages: dailyOperatingShare(r.wages,date), staff: dailyOperatingShare(r.staff,date),
      stadium: dailyOperatingShare(r.stadium,date), sponsorship: dailyOperatingShare(r.sponsorship,date),
      merchandise: dailyOperatingShare(r.merchandise,date) };
  });
  for (const r of rows) {
    r.c.balance += r.sponsorship + r.merchandise - r.wages - r.staff - r.stadium;
    asClub(s,r.c.id,() => {
      if (s.userClubId !== r.c.id || !s.ledger) return;
      const l = s.ledger;
      l.income.sponsorship += r.sponsorship; l.income.merchandise += r.merchandise;
      l.expenses.wages += r.wages; l.expenses.staff += r.staff;
      l.expenses.facilities = (l.expenses.facilities ?? 0) + r.stadium;
      l.balanceHistory.push(r.c.balance);
    });
  }
  s.independentOperatingFinanceDate = date;
  return true;
}

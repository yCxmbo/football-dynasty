const WEEK = 7 * 86_400_000;
export interface WeeklyDue { due: boolean; nextDueOn: string }
export function validFinanceDate(date: string): boolean {
  const t = Date.parse(date);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0,10) === date;
}

/** Legacy obligations establish their first prospective due date. A settled
 * obligation advances seven days from payment, never charges skipped history. */
export function weeklyDue(nextDueOn: string | undefined, date: string): WeeklyDue | undefined {
  if (!validFinanceDate(date)) return;
  const next = new Date(Date.parse(date)+WEEK).toISOString().slice(0,10);
  if (!nextDueOn || !validFinanceDate(nextDueOn)) return { due: false, nextDueOn: next };
  return nextDueOn <= date ? { due: true, nextDueOn: next } : { due: false, nextDueOn };
}

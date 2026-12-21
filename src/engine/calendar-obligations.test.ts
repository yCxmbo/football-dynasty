import { describe, expect, it } from 'vitest';
import { validFinanceDate, weeklyDue } from './calendar-obligations';

describe('calendar debt schedules', () => {
  it('migrates existing obligations prospectively and advances exactly one week after payment', () => {
    expect(weeklyDue(undefined,'2026-07-01')).toEqual({ due:false,nextDueOn:'2026-07-08' });
    expect(weeklyDue('2026-07-08','2026-07-07')).toEqual({ due:false,nextDueOn:'2026-07-08' });
    expect(weeklyDue('2026-07-08','2026-07-08')).toEqual({ due:true,nextDueOn:'2026-07-15' });
    expect(weeklyDue('2026-07-15','2026-07-08')).toEqual({ due:false,nextDueOn:'2026-07-15' });
  });
  it('handles year and leap-day boundaries, never back-charging skipped history', () => {
    expect(weeklyDue(undefined,'2026-12-28')?.nextDueOn).toBe('2027-01-04');
    expect(weeklyDue(undefined,'2028-02-23')?.nextDueOn).toBe('2028-03-01');
    expect(weeklyDue('2026-07-08','2026-07-28')).toEqual({ due:true,nextDueOn:'2026-08-04' });
  });
  it('rejects invalid dates and repairs invalid legacy due dates', () => {
    expect(validFinanceDate('2026-02-30')).toBe(false);
    expect(weeklyDue(undefined,'invalid')).toBeUndefined();
    expect(weeklyDue('invalid','2026-07-01')?.nextDueOn).toBe('2026-07-08');
  });
});

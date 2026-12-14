import { describe, expect, it } from 'vitest';
import { openWindow, nextWindow } from './windows';
import type { GameState } from './types';

const state = (country: string, today: string) => ({
  year: 2026, today, matchday: 1, calendar: [{ date: today }],
  world: { leagues: [{ id: 'a', country }] },
  independentDomesticSeasons: { a: { year: 2028 } },
}) as unknown as GameState;

describe('independent transfer windows', () => {
  it('uses actual calendar-year registration dates beyond the shared year', () => {
    const s = state('bra', '2028-02-10');
    expect(openWindow(s, 'bra')?.from).toBe('2028-01-05');
    expect(nextWindow(s, 'bra')?.from).toBe('2028-07-01');
    s.today = '2028-11-01';
    expect(openWindow(s, 'bra')).toBeUndefined();
    expect(nextWindow(s, 'bra')?.from).toBe('2029-01-05');
  });
  it('handles windows crossing the new year and inclusive boundaries', () => {
    const s = state('mex', '2028-02-02');
    expect(openWindow(s, 'mex')?.from).toBe('2027-12-15');
    s.today = '2028-02-03';
    expect(openWindow(s, 'mex')).toBeUndefined();
    expect(nextWindow(s, 'mex')?.from).toBe('2028-06-01');
  });
  it('does not grant artificial summer availability at the global calendar end', () => {
    const s = state('usa', '2028-11-10');
    s.matchday = 2;
    expect(openWindow(s, 'usa')).toBeUndefined();
    expect(nextWindow(s, 'usa')?.from).toBe('2029-01-31');
    delete s.independentDomesticSeasons;
    expect(openWindow(s, 'usa')?.from).toBe('2027-07-24');
  });
  it('leaves countries without independent records on the shared rules', () => {
    const s = state('bra', '2026-07-15');
    expect(openWindow(s, 'eng')?.from).toBe('2026-06-16');
  });
});

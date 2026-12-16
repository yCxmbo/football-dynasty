import { describe, expect, it } from 'vitest';
import { advanceIntraday } from './intraday-clock';
import { scheduleDailyEvent } from './daily-event-queue';
import { executeDueDailyEvents } from './daily-event-executor';
import { newGame, advanceDay, today } from './game';
import type { GameState } from './types';

const state = () => ({ experimentalIndependentRollover: true }) as GameState;

describe('intraday simulation clock', () => {
  it('processes only new checkpoints and resumes from a saved cursor', () => {
    const s = state();
    const seen: number[] = [];
    expect(advanceIntraday(s, '2026-12-31', 720, m => seen.push(m))).toBe(true);
    expect(seen).toEqual([480, 720]);
    const loaded = JSON.parse(JSON.stringify(s)) as GameState;
    expect(advanceIntraday(loaded, '2027-01-01', 480, m => seen.push(m))).toBe(false);
    expect(advanceIntraday(loaded, '2026-12-31', 720, m => seen.push(m))).toBe(false);
    expect(advanceIntraday(loaded, '2026-12-31', 1439, m => seen.push(m))).toBe(true);
    expect(advanceIntraday(loaded, '2027-01-02', 480, m => seen.push(m))).toBe(false);
    expect(advanceIntraday(loaded, '2027-01-01', 480, m => seen.push(m))).toBe(true);
    expect(seen).toEqual([480, 720, 1080, 1439, 480]);
  });
  it('retains the last completed checkpoint when a handler throws', () => {
    const s = state();
    const date = '2027-01-01';
    expect(() => advanceIntraday(s, date, 1439, m => { if (m === 720) throw new Error('interrupted'); })).toThrow('interrupted');
    expect(s.independentIntradayClock).toEqual({ date, minute: 480 });
    const seen: number[] = [];
    expect(advanceIntraday(s, date, 1439, m => seen.push(m))).toBe(true);
    expect(seen).toEqual([720, 1080, 1439]);
  });
  it('does not execute scheduled events before their minute', () => {
    const s = state();
    const date = '2027-01-01';
    expect(scheduleDailyEvent(s, { id: 'report', date, minute: 660, kind: 'scouting', subjectId: 'ash' })).toBe(true);
    const delivered: number[] = [];
    advanceIntraday(s, date, 1439, minute => {
      executeDueDailyEvents(s, date, { scouting: () => { delivered.push(minute); return true; } }, minute);
    });
    expect(delivered).toEqual([660]);
  });
  it('supports arbitrary minute targets, midnight events and reload without replay', () => {
    const s = state();
    const date = '2027-01-01';
    expect(scheduleDailyEvent(s, { id: 'midnight', date, minute: 0, kind: 'training', subjectId: 'ash' })).toBe(true);
    expect(scheduleDailyEvent(s, { id: 'report', date, minute: 665, kind: 'scouting', subjectId: 'ash' })).toBe(true);
    const seen: number[] = [];
    expect(advanceIntraday(s, date, 650, m => seen.push(m))).toBe(true);
    expect(seen).toEqual([0, 480, 650]);
    const loaded = JSON.parse(JSON.stringify(s)) as GameState;
    expect(advanceIntraday(loaded, date, 665, m => seen.push(m))).toBe(true);
    expect(advanceIntraday(loaded, date, 665, m => seen.push(m))).toBe(false);
    expect(advanceIntraday(loaded, date, 1440, m => seen.push(m))).toBe(false);
    expect(advanceIntraday(loaded, date, 700.5, m => seen.push(m))).toBe(false);
    expect(seen).toEqual([0, 480, 650, 665]);
  });
  it('persists the completed daily cursor during live progression only in experimental careers', () => {
    const opts = { seed: 73, userClubId: 'ash', managerName: 'Clock', currency: 'EUR' as const };
    const s = newGame({ ...opts, experimentalIndependentRollover: true });
    advanceDay(s);
    expect(s.independentIntradayClock).toEqual({ date: today(s), minute: 1439 });
    const legacy = newGame(opts);
    advanceDay(legacy);
    expect(legacy.independentIntradayClock).toBeUndefined();
  });
});

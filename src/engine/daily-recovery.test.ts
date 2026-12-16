import { describe, expect, it } from 'vitest';
import { newGame, advanceDay, today, recoveryPerDay } from './game';
import { applyDailyRecovery } from './daily-recovery';
import { squadOf } from './index';

const opts = { seed: 73, userClubId: 'ash', managerName: 'Recovery', currency: 'EUR' as const, experimentalIndependentRollover: true };

describe('calendar-based condition recovery', () => {
  it('recovers only one day, respects staff modifiers and caps condition', () => {
    const s = newGame(opts);
    const [p, q] = squadOf(s, 'ash');
    p.condition = 50;
    q.condition = 99;
    p.attributes['Natural Fitness'] = 10;
    p.age = 25;
    expect(applyDailyRecovery(s, '2026-06-17', { ash: 1.2 })).toBe(true);
    expect(p.condition).toBe(57);
    expect(q.condition).toBe(100);
    const loaded = JSON.parse(JSON.stringify(s)) as typeof s;
    expect(applyDailyRecovery(loaded, '2026-06-17', {})).toBe(false);
    expect(applyDailyRecovery(loaded, '2026-06-16', {})).toBe(false);
    expect(loaded.players[p.id].condition).toBe(57);
  });
  it('does not credit recovery before a TV-shifted fixture has actually elapsed', () => {
    const s = newGame(opts);
    const f = s.fixtures[0];
    const p = squadOf(s, f.homeId)[0];
    p.condition = 50;
    f.tv = { day: 'Mon', time: '20:00', shift: 2 };
    f.result = {} as NonNullable<typeof f.result>;
    const date = (n: number) => new Date(Date.parse(f.date) + n * 86_400_000).toISOString().slice(0, 10);
    expect(applyDailyRecovery(s, date(1), {})).toBe(true);
    expect(p.condition).toBe(50);
    expect(applyDailyRecovery(s, date(2), {})).toBe(true);
    expect(p.condition).toBe(50);
    expect(applyDailyRecovery(s, date(3), {})).toBe(true);
    expect(p.condition).toBeGreaterThan(50);
  });
  it('recovers during live non-match days in experimental careers only', () => {
    const s = newGame(opts);
    const p = squadOf(s, 'ash')[0];
    p.condition = 50;
    const expected = Math.round(50 + recoveryPerDay(s, p));
    advanceDay(s);
    expect(s.independentRecoveryDate).toBe(today(s));
    expect(p.condition).toBe(expected);
    const legacy = newGame({ ...opts, experimentalIndependentRollover: false });
    advanceDay(legacy);
    expect(legacy.independentRecoveryDate).toBeUndefined();
  });
});

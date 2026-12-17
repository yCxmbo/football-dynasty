import { describe, expect, it } from 'vitest';
import { newGame, advanceDay, today, addDays } from './game';
import { applyDailyDevelopment, dailyDevelopmentCredit, developDailyPlayer } from './daily-development';

const opts = { seed: 73, userClubId: 'ash', managerName: 'Development', currency: 'EUR' as const, experimentalIndependentRollover: true };
describe('daily player development', () => {
  it('accumulates fractional progress and respects potential and injury status', () => {
    const s = newGame(opts);
    const p = Object.values(s.players).find(p => p.age <= 21 && p.ability < 170)!;
    p.potential = 190;
    p.injuredFor = 0;
    p.trainingFatigue = 0;
    const fresh = dailyDevelopmentCredit(p, 1);
    expect(fresh).toBeGreaterThan(0);
    p.trainingFatigue = 80;
    expect(dailyDevelopmentCredit(p, 1)).toBeLessThan(fresh);
    p.trainingFatigue = 0;
    const start = p.ability;
    const date = today(s);
    for (let i = 0; i < 365; i++) developDailyPlayer(p, addDays(date, i), { factor: 2 });
    expect(p.ability).toBeGreaterThan(start);
    expect(p.ability).toBeLessThanOrEqual(p.potential);
    p.injuredFor = 2;
    const before = JSON.stringify(p);
    developDailyPlayer(p, addDays(date, 366), { factor: 2 });
    expect(JSON.stringify(p)).toBe(before);
  });
  it('preserves fractional credit across reload and rejects duplicate dates', () => {
    const s = newGame(opts);
    const date = today(s);
    const rng = s.rngState;
    expect(applyDailyDevelopment(s, date, () => ({ factor: 1 }))).toBeGreaterThan(0);
    const loaded = JSON.parse(JSON.stringify(s)) as typeof s;
    const before = JSON.stringify(loaded.players);
    expect(applyDailyDevelopment(loaded, date, () => ({ factor: 1 }))).toBe(0);
    expect(JSON.stringify(loaded.players)).toBe(before);
    expect(s.rngState).toBe(rng);
  });
  it('runs during live daily progression without modifying legacy careers', () => {
    const s = newGame(opts);
    advanceDay(s);
    expect(s.independentDevelopmentDate).toBe(today(s));
    const legacy = newGame({ ...opts, experimentalIndependentRollover: false });
    advanceDay(legacy);
    expect(legacy.independentDevelopmentDate).toBeUndefined();
  });
});

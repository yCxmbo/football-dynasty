import { describe, expect, it } from 'vitest';
import { newGame, advanceDay, today } from './game';
import { sessionAttributePool, sessionGrowthFactor, recordTrainingSessions } from './session-development';
import { developDailyPlayer } from './daily-development';

const opts = { seed: 73, userClubId: 'ash', managerName: 'Sessions', currency: 'EUR' as const, experimentalIndependentRollover: true };

describe('session-specific player development', () => {
  it('distinguishes physical, technical, tactical and goalkeeper sessions', () => {
    const s = newGame(opts);
    const p = Object.values(s.players).find(p => p.pos === 'CM')!;
    const gk = Object.values(s.players).find(p => p.pos === 'GK')!;
    expect(sessionAttributePool(p, ['fitness'])).toContain('Stamina');
    expect(sessionAttributePool(p, ['fitness'])).not.toContain('Passing');
    expect(sessionAttributePool(p, ['technical'])).toContain('Passing');
    expect(sessionAttributePool(p, ['tactical'])).toContain('Decisions');
    expect(sessionAttributePool(gk, ['technical'])).toContain('Handling');
    expect(sessionAttributePool(p, ['setpieces'])).toContain('Free Kicks');
  });
  it('applies actual fixture overrides and skips development on pure recovery days', () => {
    const s = newGame(opts);
    const date = today(s);
    const p = Object.values(s.players).find(p => p.age <= 21 && p.pos === 'CM')!;
    p.injuredFor = 0; p.potential = 200; p.dailyDevelopmentCredit = 5;
    const recovery = recordTrainingSessions(['technical'], date, 'high', false, true);
    expect(sessionGrowthFactor(recovery)).toBe(0);
    const before = JSON.stringify(p);
    developDailyPlayer(p, date, { factor: 1, session: recovery });
    expect(JSON.stringify(p)).toBe(before);
    expect(recordTrainingSessions(['fitness'], date, 'normal', true, true).sessions).toEqual(['match']);
    const fitness = recordTrainingSessions(['fitness'], date, 'normal', false, false);
    const attrs = { ...p.attributes };
    developDailyPlayer(p, date, { factor: 1, session: fitness });
    const changed = Object.keys(attrs).filter(a => attrs[a] !== p.attributes[a]);
    expect(changed.length).toBeGreaterThan(0);
    expect(changed.every(a => sessionAttributePool(p, ['fitness']).includes(a))).toBe(true);
  });
  it('persists current session records for both human and AI clubs', () => {
    const s = newGame(opts);
    advanceDay(s);
    expect(s.independentTrainingSessions?.ash?.date).toBe(today(s));
    const ai = Object.keys(s.independentTrainingSessions ?? {}).find(id => id !== 'ash')!;
    expect(ai).toBeTruthy();
    expect(s.independentTrainingSessions?.[ai]?.date).toBe(today(s));
    const loaded = JSON.parse(JSON.stringify(s)) as typeof s;
    expect(loaded.independentTrainingSessions).toEqual(s.independentTrainingSessions);
    const legacy = newGame({ ...opts, experimentalIndependentRollover: false });
    advanceDay(legacy);
    expect(legacy.independentTrainingSessions).toBeUndefined();
  });
});

import { describe, expect, it } from 'vitest';
import { planDomesticRounds } from './fixture-dates';

describe('domestic round planning', () => {
  it('keeps calendar-year leagues within their domestic year', () => {
    for (const [country, count] of [['usa', 34], ['bra', 38], ['arg', 30]] as const) {
      const rounds = planDomesticRounds(country, 2026, count);
      expect(rounds).toHaveLength(count);
      expect(rounds.every(r => r.date.startsWith('2026-'))).toBe(true);
      expect(new Set(rounds.map(r => r.date)).size).toBe(count);
      expect(rounds.map(r => r.date)).toEqual(rounds.map(r => r.date).sort());
    }
  });
  it('spreads European rounds across a cross-year season', () => {
    const rounds = planDomesticRounds('eng', 2026, 38);
    expect(rounds[0]).toEqual({ round: 1, date: '2026-08-08' });
    expect(rounds[37].date.startsWith('2027-')).toBe(true);
    expect(rounds.every(r => new Date(r.date).getUTCDay() === 6)).toBe(true);
  });
  it('uses midweek dates for congested schedules', () => {
    const rounds = planDomesticRounds('bra', 2026, 38);
    expect(rounds.some(r => new Date(r.date).getUTCDay() === 3)).toBe(true);
    expect(rounds.map(r => r.round)).toEqual(Array.from({ length: 38 }, (_, i) => i + 1));
  });
  it('handles empty and single-round seasons and rejects impossible counts', () => {
    expect(planDomesticRounds('eng', 2026, 0)).toEqual([]);
    expect(planDomesticRounds('eng', 2026, 1)).toEqual([{ round: 1, date: '2026-08-08' }]);
    for (const count of [-1, 1.5, 100]) expect(() => planDomesticRounds('eng', 2026, count)).toThrow(RangeError);
  });
});

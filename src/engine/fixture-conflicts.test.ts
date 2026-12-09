import { describe, expect, it } from 'vitest';
import { planDomesticRounds } from './fixture-dates';

describe('domestic fixture conflicts', () => {
  it('avoids reserved fixtures and surrounding recovery days', () => {
    const reservedDates = ['2026-08-08', '2026-08-19', '2026-12-26'];
    const rounds = planDomesticRounds('eng', 2026, 38, { reservedDates });
    expect(rounds).toHaveLength(38);
    for (const round of rounds) for (const reserved of reservedDates) {
      expect(Math.abs(Date.parse(round.date) - Date.parse(reserved))).toBeGreaterThanOrEqual(3 * 86400000);
    }
  });
  it('maintains a configurable minimum gap between rounds', () => {
    const rounds = planDomesticRounds('eng', 2026, 30, { minimumGapDays: 7 });
    for (let i = 1; i < rounds.length; i++) {
      expect(Date.parse(rounds[i].date) - Date.parse(rounds[i - 1].date)).toBeGreaterThanOrEqual(7 * 86400000);
    }
  });
  it('rejects impossible schedules rather than silently overlapping fixtures', () => {
    expect(() => planDomesticRounds('bra', 2026, 38, { minimumGapDays: 7 })).toThrow(RangeError);
    expect(() => planDomesticRounds('eng', 2026, 38, { reservedDates: ['invalid'] })).toThrow(RangeError);
    expect(() => planDomesticRounds('eng', 2026, 38, { minimumGapDays: 0 })).toThrow(RangeError);
  });
});

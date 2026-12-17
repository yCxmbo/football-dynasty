import { describe, expect, it } from 'vitest';
import { personalityDissatisfactionDelta, dissatisfactionEscalation, dissatisfactionStage, progressDailyDissatisfaction } from './daily-morale';
import type { Player } from './types';
const ctx = { games: 0, form: 0, expectedShare: 0.6, atmosphere: 50, support: 0, trust: 50 };
describe('daily dissatisfaction', () => {
  it('escalates once per date and recovers', () => {
    const p = { morale: 'low', injuredFor: 0 } as Player;
    progressDailyDissatisfaction(p, '2026-08-01', ctx);
    progressDailyDissatisfaction(p, '2026-08-01', ctx);
    expect(p.dailyDissatisfaction?.score).toBe(1);
    p.morale = 'high';
    progressDailyDissatisfaction(p, '2026-08-02', ctx);
    expect(p.dailyDissatisfaction?.score).toBe(0);
  });
  it('caps pressure and exposes escalation thresholds', () => {
    const p = { morale: 'low', injuredFor: 0, dailyDissatisfaction: { score: 99.5, date: '2026-08-01' } } as Player;
    progressDailyDissatisfaction(p, '2026-08-02', ctx);
    expect(p.dailyDissatisfaction?.score).toBe(100);
    expect([0,25,50,75,90].map(dissatisfactionStage)).toEqual(['satisfied','concerned','unhappy','complaint','transfer-request-risk']);
  });
});

it('only reports upward actionable stage crossings', () => {
  expect(dissatisfactionEscalation(24, 25)).toBeUndefined();
  expect(dissatisfactionEscalation(49, 50)).toBe('unhappy');
  expect(dissatisfactionEscalation(50, 51)).toBeUndefined();
  expect(dissatisfactionEscalation(74, 75)).toBe('complaint');
  expect(dissatisfactionEscalation(89, 90)).toBe('transfer-request-risk');
  expect(dissatisfactionEscalation(90, 75)).toBeUndefined();
});

it('uses professionalism to moderate escalation and recovery', () => {
  expect(personalityDissatisfactionDelta(4, 1)).toBe(5);
  expect(personalityDissatisfactionDelta(4, 20)).toBe(3);
  expect(personalityDissatisfactionDelta(-4, 1)).toBe(-3);
  expect(personalityDissatisfactionDelta(-4, 20)).toBe(-5);
  expect(personalityDissatisfactionDelta(4)).toBe(4);
  expect(personalityDissatisfactionDelta(4, NaN)).toBe(4);
  expect(personalityDissatisfactionDelta(4, 100)).toBe(3);
});

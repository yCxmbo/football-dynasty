import { describe, expect, it } from 'vitest';
import { dissatisfactionStage, progressDailyDissatisfaction } from './daily-morale';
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

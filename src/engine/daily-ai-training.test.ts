import { describe, expect, it } from 'vitest';
import { newGame, advanceDay, today } from './game';
import { aiTrainingPlan, applyDailyAITraining } from './daily-ai-training';
import { squadOf } from './index';

const opts = { seed: 73, userClubId: 'ash', managerName: 'AI training', currency: 'EUR' as const, experimentalIndependentRollover: true };

describe('daily AI training', () => {
  it('adjusts training for fixtures, congestion and tired players', () => {
    const s = newGame(opts);
    const squad = squadOf(s, 'ash');
    for (const p of squad) { p.condition = 100; p.trainingFatigue = 0; }
    const ctx = { matchDay: false, recoveryDay: false, upcoming: 4, congested: false };
    expect(aiTrainingPlan(squad, ctx).week.Mon).toEqual(['fitness', 'technical']);
    expect(aiTrainingPlan(squad, { ...ctx, upcoming: 1 }).week.Mon).toEqual(['matchprep']);
    expect(aiTrainingPlan(squad, { ...ctx, recoveryDay: true }).week.Mon).toEqual(['recovery']);
    expect(aiTrainingPlan(squad, { ...ctx, matchDay: true }).week.Mon).toEqual(['match']);
    expect(aiTrainingPlan(squad, { ...ctx, congested: true }).intensity).toBe('low');
    squad[0].condition = 65;
    expect(aiTrainingPlan(squad, ctx).individualLoad?.[squad[0].id]).toBe('light');
  });
  it('processes AI clubs once per day and leaves human squads untouched', () => {
    const s = newGame(opts);
    const human = squadOf(s, 'ash')[0];
    human.trainingFatigue = 42;
    const date = today(s);
    expect(applyDailyAITraining(s, date)).toBeGreaterThan(0);
    expect(human.trainingFatigue).toBe(42);
    expect(s.independentTrainingDates?.ash).toBeUndefined();
    const loaded = JSON.parse(JSON.stringify(s)) as typeof s;
    expect(applyDailyAITraining(loaded, date)).toBe(0);
    expect(applyDailyAITraining(loaded, 'invalid')).toBe(0);
  });
  it('runs for human and AI clubs during live daily progression', () => {
    const s = newGame(opts);
    const ai = Object.values(s.players).find(p => p.clubId !== 'ash' && s.clubs[p.clubId] && p.squad === 'First team')!;
    advanceDay(s);
    expect(s.independentTrainingDates?.[ai.clubId]).toBe(today(s));
    expect(s.independentTrainingDates?.ash).toBe(today(s));
    expect(ai.trainingFatigue).toBeGreaterThanOrEqual(0);
    const legacy = newGame({ ...opts, experimentalIndependentRollover: false });
    advanceDay(legacy);
    expect(legacy.independentTrainingDates).toBeUndefined();
  });
});

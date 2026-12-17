import { describe, expect, it } from 'vitest';
import { newGame, today, addDays } from './game';
import { recordDevelopmentAppearances, recentDevelopmentMinutes, playingTimeDevelopmentFactor, pruneDevelopmentAppearances } from './playing-time-development';
import type { Fixture } from './types';

const opts = { seed: 73, userClubId: 'ash', managerName: 'Minutes', currency: 'EUR' as const, experimentalIndependentRollover: true };

describe('playing time development', () => {
  it('records actual minutes once and does not credit future or same-day appearances', () => {
    const s = newGame(opts);
    const p = Object.values(s.players).find(p => p.clubId === 'ash' && p.squad === 'First team')!;
    p.age = 20;
    const date = today(s);
    const f = { ...s.fixtures[0], date, tv: undefined, result: { ratings: { home: [{ playerId: p.id, minutes: 90 }], away: [] } } } as unknown as Fixture;
    recordDevelopmentAppearances(s, f);
    recordDevelopmentAppearances(s, f);
    expect(p.developmentAppearances).toHaveLength(1);
    expect(recentDevelopmentMinutes(p, date)).toBe(0);
    expect(recentDevelopmentMinutes(p, addDays(date, 1))).toBe(90);
    expect(playingTimeDevelopmentFactor(p, addDays(date, 1))).toBeGreaterThan(playingTimeDevelopmentFactor(p, date));
    const loaded = JSON.parse(JSON.stringify(s)) as typeof s;
    expect(recentDevelopmentMinutes(loaded.players[p.id], addDays(date, 28))).toBe(90);
    pruneDevelopmentAppearances(loaded.players[p.id], addDays(date, 29));
    expect(loaded.players[p.id].developmentAppearances).toBeUndefined();
  });
  it('weights substitute minutes and friendlies and caps the development bonus', () => {
    const s = newGame(opts);
    const p = Object.values(s.players).find(p => p.clubId === 'ash' && p.squad === 'First team')!;
    p.age = 20;
    const date = today(s), previous = addDays(date, -1);
    p.developmentAppearances = [{ fixtureId: 'sub', date: previous, minutes: 20, friendly: false }, { fixtureId: 'friendly', date: previous, minutes: 90, friendly: true }];
    expect(recentDevelopmentMinutes(p, date)).toBe(65);
    const sub = playingTimeDevelopmentFactor(p, date);
    p.developmentAppearances = Array.from({ length: 6 }, (_, i) => ({ fixtureId: String(i), date: previous, minutes: 90, friendly: false }));
    expect(playingTimeDevelopmentFactor(p, date)).toBeCloseTo(1.2);
    expect(sub).toBeLessThan(1.2);
    p.age = 30;
    expect(playingTimeDevelopmentFactor(p, date)).toBe(1);
  });
  it('does not collect minutes in standard careers', () => {
    const s = newGame({ ...opts, experimentalIndependentRollover: false });
    const p = Object.values(s.players)[0];
    const f = { ...s.fixtures[0], result: { ratings: { home: [{ playerId: p.id, minutes: 90 }], away: [] } } } as unknown as Fixture;
    recordDevelopmentAppearances(s, f);
    expect(p.developmentAppearances).toBeUndefined();
  });
});

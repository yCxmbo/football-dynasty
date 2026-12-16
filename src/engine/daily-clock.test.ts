import { describe, expect, it } from 'vitest';
import { newGame, advanceDay, playMatchday, today, fixturesToday } from './game';
import { claimIndependentDay } from './daily-clock';
import type { GameState } from './types';

const opts = { seed: 73, userClubId: 'ash', managerName: 'Daily clock', currency: 'EUR' as const, experimentalIndependentRollover: true };

describe('independent daily clock', () => {
  it('rejects duplicates, skipped dates, backwards dates and invalid dates across reload', () => {
    const s = {} as GameState;
    expect(claimIndependentDay(s, '2026-12-31')).toBe(true);
    const restored = JSON.parse(JSON.stringify(s)) as GameState;
    expect(claimIndependentDay(restored, '2026-12-31')).toBe(false);
    expect(claimIndependentDay(restored, '2027-01-02')).toBe(false);
    expect(claimIndependentDay(restored, '2026-12-30')).toBe(false);
    expect(claimIndependentDay(restored, '2027-02-30')).toBe(false);
    expect(claimIndependentDay(restored, '2027-01-01')).toBe(true);
  });
  it('processes the same intervening daily events whether advancing one day or to a matchday', () => {
    const direct = newGame(opts);
    const stepped = structuredClone(direct);
    let steps = 0;
    while (!fixturesToday(stepped) && steps++ < 150) {
      advanceDay(stepped);
      expect(stepped.independentDailyProcessedOn).toBe(today(stepped));
    }
    expect(fixturesToday(stepped)).toBe(true);
    advanceDay(stepped);
    playMatchday(direct);
    expect(direct.independentDailyProcessedOn).toBe(today(direct));
    expect(direct).toEqual(stepped);
  });
  it('does not add daily checkpoints to standard careers', () => {
    const s = newGame({ ...opts, experimentalIndependentRollover: false });
    advanceDay(s);
    expect(s.independentDailyProcessedOn).toBeUndefined();
  });
});

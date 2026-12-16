import { describe, expect, it } from 'vitest';
import { runDailyEvents, type DailyEventHandlers } from './daily-events';
import type { GameState } from './types';

function recorder(log: string[]): DailyEventHandlers {
  return {
    notifications: () => log.push('notifications'),
    market: () => log.push('market'),
    broadcast: () => log.push('broadcast'),
    manager: () => log.push('manager'),
  };
}

describe('daily event scheduler', () => {
  it('runs phases in fixed dependency order regardless of handler insertion order', () => {
    const s = {} as GameState;
    const log: string[] = [];
    expect(runDailyEvents(s, '2026-12-31', true, recorder(log))).toBe(true);
    expect(log).toEqual(['manager', 'broadcast', 'market', 'notifications']);
    const loaded = JSON.parse(JSON.stringify(s)) as GameState;
    expect(runDailyEvents(loaded, '2026-12-31', true, recorder(log))).toBe(false);
    expect(runDailyEvents(loaded, '2027-01-02', true, recorder(log))).toBe(false);
    expect(log).toHaveLength(4);
    expect(runDailyEvents(loaded, '2027-01-01', true, recorder(log))).toBe(true);
    expect(log).toEqual(['manager', 'broadcast', 'market', 'notifications', 'manager', 'broadcast', 'market', 'notifications']);
  });
  it('resumes an interrupted scheduled phase without repeating completed manager work', () => {
    const s = {} as GameState;
    const log: string[] = [];
    const date = '2027-01-01';
    expect(() => runDailyEvents(s, date, true, { ...recorder(log), scheduled: () => { throw new Error('interrupted'); } })).toThrow('interrupted');
    expect(log).toEqual(['manager']);
    expect(s.independentDailyProcessedOn).toBeUndefined();
    expect(s.independentDailyProgress).toEqual({ date, nextPhase: 1 });
    const loaded = JSON.parse(JSON.stringify(s)) as GameState;
    expect(runDailyEvents(loaded, '2027-01-02', true, recorder(log))).toBe(false);
    expect(runDailyEvents(loaded, date, true, { ...recorder(log), scheduled: () => log.push('scheduled') })).toBe(true);
    expect(log).toEqual(['manager', 'scheduled', 'broadcast', 'market', 'notifications']);
    expect(loaded.independentDailyProgress).toBeUndefined();
    expect(loaded.independentDailyProcessedOn).toBe(date);
  });
  it('keeps the legacy daily path unguarded and does not write experimental metadata', () => {
    const s = {} as GameState;
    const log: string[] = [];
    expect(runDailyEvents(s, '2026-12-31', false, recorder(log))).toBe(true);
    expect(runDailyEvents(s, '2026-12-31', false, recorder(log))).toBe(true);
    expect(log).toHaveLength(8);
    expect(s.independentDailyProcessedOn).toBeUndefined();
  });
});

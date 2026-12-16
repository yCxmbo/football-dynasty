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
  it('keeps the legacy daily path unguarded and does not write experimental metadata', () => {
    const s = {} as GameState;
    const log: string[] = [];
    expect(runDailyEvents(s, '2026-12-31', false, recorder(log))).toBe(true);
    expect(runDailyEvents(s, '2026-12-31', false, recorder(log))).toBe(true);
    expect(log).toHaveLength(8);
    expect(s.independentDailyProcessedOn).toBeUndefined();
  });
});

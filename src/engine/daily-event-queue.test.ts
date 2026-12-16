import { describe, expect, it } from 'vitest';
import { scheduleDailyEvent, dueDailyEvents, acknowledgeDailyEvent, type ScheduledDailyEvent } from './daily-event-queue';
import type { GameState } from './types';

const event = (id: string, minute = 600): ScheduledDailyEvent => ({ id, minute, date: '2027-01-01', kind: 'training', subjectId: 'club' });
const state = () => ({ experimentalIndependentRollover: true, independentDailyProcessedOn: '2026-12-31' }) as GameState;

describe('persistent daily event queue', () => {
  it('orders work deterministically and preserves pending events across reload', () => {
    const s = state();
    expect(scheduleDailyEvent(s, event('z'))).toBe(true);
    expect(scheduleDailyEvent(s, event('a'))).toBe(true);
    expect(scheduleDailyEvent(s, event('early', 480))).toBe(true);
    expect(scheduleDailyEvent(s, { ...event('medical'), kind: 'medical' })).toBe(true);
    expect(scheduleDailyEvent(s, event('a'))).toBe(false);
    const loaded = JSON.parse(JSON.stringify(s)) as GameState;
    expect(dueDailyEvents(loaded, '2027-01-01', 599).map(e => e.id)).toEqual(['early']);
    expect(dueDailyEvents(loaded, '2027-01-02').map(e => e.id)).toEqual(['early', 'a', 'z', 'medical']);
    expect(acknowledgeDailyEvent(loaded, 'a', '2027-01-01', 599)).toBe(false);
    expect(acknowledgeDailyEvent(loaded, 'a', '2027-01-01', 600)).toBe(true);
    expect(acknowledgeDailyEvent(loaded, 'a', '2027-01-02')).toBe(false);
    expect(dueDailyEvents(loaded, '2027-01-02').map(e => e.id)).toEqual(['early', 'z', 'medical']);
  });
  it('rejects invalid dates, completed days and legacy scheduling', () => {
    const s = state();
    expect(scheduleDailyEvent(s, { ...event('past'), date: '2026-12-31' })).toBe(false);
    expect(scheduleDailyEvent(s, { ...event('invalid'), date: '2027-02-30' })).toBe(false);
    expect(scheduleDailyEvent(s, event('late', 1440))).toBe(false);
    expect(scheduleDailyEvent(s, event('negative', -1))).toBe(false);
    expect(scheduleDailyEvent({} as GameState, event('legacy'))).toBe(false);
    expect(s.independentDailyQueue).toBeUndefined();
  });
  it('returns detached snapshots and leaves work pending until acknowledged', () => {
    const s = state();
    const item = event('session');
    expect(scheduleDailyEvent(s, item)).toBe(true);
    item.subjectId = 'changed';
    const due = dueDailyEvents(s, '2027-01-01');
    due[0].subjectId = 'changed again';
    expect(dueDailyEvents(s, '2027-01-01')[0].subjectId).toBe('club');
  });
});

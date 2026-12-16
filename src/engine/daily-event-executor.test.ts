import { describe, expect, it } from 'vitest';
import { executeDueDailyEvents } from './daily-event-executor';
import { scheduleDailyEvent, dueDailyEvents } from './daily-event-queue';
import { newGame, advanceDay, today } from './game';
import { addAssignment } from './network';
import type { GameState } from './types';

describe('scheduled daily execution', () => {
  it('acknowledges successful events and preserves unsupported or deferred work', () => {
    const s = { experimentalIndependentRollover: true } as GameState;
    const date = '2027-01-01';
    for (const id of ['a', 'b', 'c']) expect(scheduleDailyEvent(s, { id, date, minute: 660, kind: id === 'c' ? 'medical' : 'scouting', subjectId: 'club' })).toBe(true);
    expect(executeDueDailyEvents(s, date, { scouting: e => e.id === 'a' }, 659)).toEqual([]);
    expect(executeDueDailyEvents(s, date, { scouting: e => e.id === 'a' })).toEqual(['a']);
    expect(dueDailyEvents(s, date).map(e => e.id)).toEqual(['c', 'b']);
    expect(() => executeDueDailyEvents(s, date, { scouting: () => { throw new Error('interrupted'); } })).toThrow('interrupted');
    expect(dueDailyEvents(s, date).map(e => e.id)).toEqual(['c', 'b']);
    const loaded = JSON.parse(JSON.stringify(s)) as GameState;
    expect(executeDueDailyEvents(loaded, date, { scouting: () => true }, 1439, 1)).toEqual(['b']);
    expect(dueDailyEvents(loaded, date).map(e => e.id)).toEqual(['c']);
  });
  it('executes scouting assignments through live daily progression', () => {
    const s = newGame({ seed: 73, userClubId: 'ash', managerName: 'Scout', currency: 'EUR', experimentalIndependentRollover: true });
    expect(addAssignment(s, { kind: 'brief' }, 2)).toBeNull();
    const from = today(s);
    for (let i = 0; i < 7; i++) advanceDay(s);
    expect(today(s)).not.toBe(from);
    expect(s.network?.assignments[0]?.last).toBe(today(s));
    expect(s.independentDailyQueue?.length).toBe(0);
  });
});

import { describe, expect, it } from 'vitest';
import { postponeLeagueRound } from './calendar-postponement';
import type { GameState } from './types';

const state = () => ({
  matchday: 1,
  comps: { l: { kind: 'league' }, other: { kind: 'league' }, cup: { kind: 'cup' } },
  calendar: [
    { index: 1, date: '2026-08-01', week: 1, entries: [] },
    { index: 2, date: '2026-08-08', week: 2, entries: [{ comp: 'l', round: 'Matchday 1' }, { comp: 'other', round: 'Matchday 1' }] },
    { index: 3, date: '2026-08-12', week: 2, entries: [{ comp: 'cup', round: 'Final' }] },
  ],
  fixtures: [{ id: 'f', comp: 'l', round: 'Matchday 1', date: '2026-08-08', matchday: 2, homeId: 'a', awayId: 'b' }],
}) as unknown as Pick<GameState, 'calendar' | 'fixtures' | 'comps' | 'matchday' | 'pendingLive' | 'today'>;

describe('safe calendar postponement', () => {
  it('moves the round and fixture together without changing slot indices', () => {
    const s = state();
    expect(postponeLeagueRound(s, 'l', 'Matchday 1', 3)).toBe(true);
    expect(s.fixtures[0]).toMatchObject({ date: '2026-08-12', matchday: 3 });
    expect(s.calendar[1].entries).toEqual([{ comp: 'other', round: 'Matchday 1' }]);
    expect(s.calendar[2].entries).toContainEqual({ comp: 'l', round: 'Matchday 1' });
    expect(s.calendar.map(x => x.index)).toEqual([1, 2, 3]);
  });
  it('rejects a conflicting target without changing state', () => {
    const s = state();
    s.fixtures.push({ ...s.fixtures[0], id: 'cup', comp: 'cup', date: '2026-08-12', matchday: 3 });
    const before = JSON.stringify(s);
    expect(postponeLeagueRound(s, 'l', 'Matchday 1', 3)).toBe(false);
    expect(JSON.stringify(s)).toBe(before);
  });
  it('protects the current slot and completed fixtures', () => {
    const s = state();
    s.matchday = 2;
    expect(postponeLeagueRound(s, 'l', 'Matchday 1', 3)).toBe(false);
    s.matchday = 1;
    s.fixtures[0].result = {} as NonNullable<GameState['fixtures'][number]['result']>;
    expect(postponeLeagueRound(s, 'l', 'Matchday 1', 3)).toBe(false);
  });
  it('rejects crossing a week boundary or emptying the source slot', () => {
    const s = state();
    s.calendar[2].week = 3;
    expect(postponeLeagueRound(s, 'l', 'Matchday 1', 3)).toBe(false);
    s.calendar[2].week = 2;
    s.calendar[1].entries.pop();
    expect(postponeLeagueRound(s, 'l', 'Matchday 1', 3)).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { windowEventCandidates, windowEventKey } from './windows';
import type { GameState } from './types';

const state = () => ({
  year: 2026, today: '2028-01-02', matchday: 1, calendar: [],
  world: { leagues: [{ id: 'a', country: 'bra' }] },
  independentDomesticSeasons: { a: { year: 2028 } },
}) as unknown as GameState;

describe('independent transfer window events', () => {
  it('selects approaching, open and just closed windows without replaying old closures', () => {
    const s = state();
    const first = windowEventCandidates(s, 'bra');
    expect(first.map(w => w.from)).toEqual(['2028-01-05']);
    s.today = '2028-03-04';
    expect(windowEventCandidates(s, 'bra')[0]?.to).toBe('2028-03-03');
    s.today = '2028-03-05';
    expect(windowEventCandidates(s, 'bra')).toEqual([]);
    s.today = '2029-01-02';
    const second = windowEventCandidates(s, 'bra')[0];
    expect(windowEventKey(s, 'bra', second)).not.toBe(windowEventKey(s, 'bra', first[0]));
  });
  it('keeps shared career event identities and windows unchanged', () => {
    const s = state();
    delete s.independentDomesticSeasons;
    const windows = windowEventCandidates(s, 'bra');
    expect(windows.map(w => w.from)).toEqual(['2026-07-01', '2027-01-05']);
    expect(windowEventKey(s, 'bra', windows[0])).toBe('Summer');
  });
});

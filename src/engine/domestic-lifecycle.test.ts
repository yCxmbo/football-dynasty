import { describe, expect, it } from 'vitest';
import { domesticSeasonRecord, recordDomesticCompletion } from './domestic-lifecycle';
import type { GameState } from './types';

const state = () => ({
  year: 2026,
  comps: { a: { id: 'a', kind: 'league' }, b: { id: 'b', kind: 'league' } },
  calendar: [{ index: 1, entries: [{ comp: 'a' }, { comp: 'b' }] }],
  fixtures: [{ comp: 'a', matchday: 1, result: {} }, { comp: 'b', matchday: 1 }],
  cups: {},
}) as unknown as Pick<GameState, 'year' | 'domesticSeasons' | 'calendar' | 'fixtures' | 'comps' | 'cups'>;

describe('domestic lifecycle records', () => {
  it('reads legacy saves without mutating them', () => {
    const s = state();
    expect(domesticSeasonRecord(s, 'a')).toEqual({ year: 2026 });
    expect(s.domesticSeasons).toBeUndefined();
  });
  it('records a completed league once, independently of unfinished leagues', () => {
    const s = state();
    expect(recordDomesticCompletion(s, 'b')).toBe(false);
    expect(recordDomesticCompletion(s, 'a')).toBe(true);
    expect(recordDomesticCompletion(s, 'a')).toBe(false);
    expect(s.domesticSeasons).toEqual({ a: { year: 2026, finalizedYear: 2026 } });
  });
  it('preserves the duplicate guard after serialization', () => {
    const s = state();
    recordDomesticCompletion(s, 'a');
    const loaded = JSON.parse(JSON.stringify(s)) as ReturnType<typeof state>;
    expect(recordDomesticCompletion(loaded, 'a')).toBe(false);
  });
  it('does not carry completion into a new shared season', () => {
    const s = state();
    recordDomesticCompletion(s, 'a');
    s.year++;
    delete s.fixtures[0].result;
    expect(domesticSeasonRecord(s, 'a')).toEqual({ year: 2027 });
    expect(recordDomesticCompletion(s, 'a')).toBe(false);
  });
});

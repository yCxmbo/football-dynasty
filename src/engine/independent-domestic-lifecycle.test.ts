import { describe, expect, it } from 'vitest';
import { independentDomesticYear, markIndependentDomesticCompletion, advanceIndependentDomesticYear } from './domestic-lifecycle';
import type { GameState } from './types';

const state = () => ({
  year: 2026,
  comps: { a: { id: 'a', kind: 'league' }, b: { id: 'b', kind: 'league' } },
  calendar: [{ index: 1, entries: [{ comp: 'a' }, { comp: 'b' }] }],
  fixtures: [{ comp: 'a', matchday: 1, result: {} }, { comp: 'b', matchday: 1 }],
  cups: {},
}) as unknown as GameState;

describe('independent domestic year ledger', () => {
  it('advances only the completed league and rejects stale results', () => {
    const s = state();
    expect(markIndependentDomesticCompletion(s, 'b')).toBe(false);
    expect(markIndependentDomesticCompletion(s, 'a')).toBe(true);
    expect(markIndependentDomesticCompletion(s, 'a')).toBe(false);
    expect(advanceIndependentDomesticYear(s, 'a')).toBe(false);
    delete s.fixtures[0].result;
    expect(advanceIndependentDomesticYear(s, 'a')).toBe(true);
    expect(independentDomesticYear(s, 'a')).toEqual({ year: 2027 });
    expect(independentDomesticYear(s, 'b')).toEqual({ year: 2026 });
    expect(s.year).toBe(2026);
    expect(advanceIndependentDomesticYear(s, 'a')).toBe(false);
  });
  it('preserves explicit years across serialization and shared-year changes', () => {
    const s = state();
    markIndependentDomesticCompletion(s, 'a');
    const loaded = JSON.parse(JSON.stringify(s)) as GameState;
    loaded.year++;
    expect(independentDomesticYear(loaded, 'a')).toEqual({ year: 2026, finalizedYear: 2026 });
    expect(markIndependentDomesticCompletion(loaded, 'a')).toBe(false);
    expect(loaded.domesticSeasons).toBeUndefined();
  });
});

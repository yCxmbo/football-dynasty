import { describe, expect, it } from 'vitest';
import type { GameState } from './types';
import { continentalSeasonRecord, recordContinentalQualification, continentalSeasonComplete, markContinentalCompletion } from './continental-lifecycle';

function setup() {
  return {
    year: 2026, matchday: 1,
    comps: { c: { id: 'c', kind: 'continental' } },
    clubs: { a: {}, b: {} },
    world: { continental: [{ id: 'c', places: { x: 1, y: 1 } }] },
    calendar: [{ index: 1, date: '2029-06-01', entries: [{ comp: 'c', round: 'Final' }] }],
    fixtures: [], cups: {}, qualified: {},
  } as unknown as GameState;
}

describe('independent continental lifecycle', () => {
  it('stores detached qualification metadata independently of the shared year', () => {
    const s = setup();
    expect(continentalSeasonRecord(s, 'c')).toEqual({ year: 2026 });
    const plan = { sourceYears: { x: 2027, y: 2028 }, entrants: { c: ['a', 'b'] } };
    expect(recordContinentalQualification(s, 'c', 2029, plan)).toBe(true);
    plan.entrants.c.pop();
    plan.sourceYears.x = 2029;
    expect(continentalSeasonRecord(s, 'c')).toEqual({ year: 2029, qualification: { sourceYears: { x: 2027, y: 2028 }, entrants: ['a', 'b'] } });
    expect(recordContinentalQualification(s, 'c', 2029, plan)).toBe(false);
    expect(s.qualified).toEqual({});
    const copy = continentalSeasonRecord(s, 'c');
    copy.qualification!.entrants.pop();
    expect(continentalSeasonRecord(s, 'c').qualification!.entrants).toHaveLength(2);
  });
  it('only finalizes once all scheduled rounds and the final have completed', () => {
    const s = setup();
    expect(recordContinentalQualification(s, 'c', 2029, { sourceYears: { x: 2028, y: 2028 }, entrants: { c: ['a', 'b'] } })).toBe(true);
    expect(markContinentalCompletion(s, 'c')).toBe(false);
    s.fixtures.push({ id: 'f', comp: 'c', round: 'Final', matchday: 1, date: '2029-06-01', homeId: 'a', awayId: 'b', result: { score: [2, 1] } as NonNullable<GameState['fixtures'][number]['result']> });
    s.cups.c = { round: 0, alive: ['a'], exits: {}, winner: 'a', runnerUp: 'b' };
    expect(continentalSeasonComplete(s, 'c')).toBe(false);
    s.matchday = 2;
    expect(markContinentalCompletion(s, 'c')).toBe(true);
    expect(markContinentalCompletion(s, 'c')).toBe(false);
    expect(JSON.parse(JSON.stringify(s)).independentContinentalSeasons.c.finalizedYear).toBe(2029);
  });
  it('rejects duplicate entrants and future domestic source years', () => {
    const s = setup();
    expect(recordContinentalQualification(s, 'c', 2029, { sourceYears: { x: 2028, y: 2028 }, entrants: { c: ['a', 'a'] } })).toBe(false);
    expect(recordContinentalQualification(s, 'c', 2029, { sourceYears: { x: 2030, y: 2028 }, entrants: { c: ['a', 'b'] } })).toBe(false);
    expect(s.independentContinentalSeasons).toBeUndefined();
  });
});

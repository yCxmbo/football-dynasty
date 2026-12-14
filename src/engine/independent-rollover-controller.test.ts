import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { independentRolloverCandidates, prepareIndependentRollovers } from './independent-rollover-controller';
import type { GameState } from './types';

describe('independent rollover controller', () => {
  it('leaves legacy careers and unfinished enabled countries untouched', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    expect(independentRolloverCandidates(s)).toEqual({ countries: [], continental: [] });
    expect(prepareIndependentRollovers(s).state).toBe(s);
    s.independentDomesticSeasons = Object.fromEntries(s.world.leagues.filter(l => l.country === 'eng').map(l => [l.id, { year: s.year }]));
    const before = JSON.stringify(s);
    expect(independentRolloverCandidates(s).countries).toEqual([]);
    expect(prepareIndependentRollovers(s).state).toBe(s);
    expect(JSON.stringify(s)).toBe(before);
  });
  it('detects completed enabled continental fields but defers incomplete batches and missing archives', () => {
    const s = {
      year: 2028, today: '2029-06-02', matchday: 2,
      world: { leagues: [], cups: [], continental: [{ id: 'c', places: { x: 1 } }, { id: 'd', places: { x: 1 } }] },
      comps: { c: { id: 'c', kind: 'continental' }, d: { id: 'd', kind: 'continental' } },
      calendar: [{ index: 1, date: '2029-06-01', entries: [{ comp: 'c', round: 'Final' }] }],
      fixtures: [{ id: 'f', comp: 'c', round: 'Final', matchday: 1, date: '2029-06-01', homeId: 'a', awayId: 'b', result: { score: [2, 1] } }],
      cups: { c: { winner: 'a', runnerUp: 'b' } },
      independentContinentalSeasons: { c: { year: 2028 }, d: { year: 2028 } },
    } as unknown as GameState;
    expect(independentRolloverCandidates(s)).toEqual({ countries: [], continental: ['c'] });
    const before = JSON.stringify(s);
    const result = prepareIndependentRollovers(s);
    expect(result.state).toBe(s);
    expect(result.deferredContinental).toEqual(['c']);
    expect(result.continental).toEqual([]);
    expect(JSON.stringify(s)).toBe(before);
    delete s.independentContinentalSeasons;
    expect(independentRolloverCandidates(s).continental).toEqual([]);
  });
  it('blocks rollover detection while a live match is pending', () => {
    const s = { pendingLive: { a: {} } } as unknown as GameState;
    expect(independentRolloverCandidates(s)).toEqual({ countries: [], continental: [] });
  });
});

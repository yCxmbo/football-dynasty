import { describe, expect, it } from 'vitest';
import type { GameState, Fixture } from './types';
import { recordIndependentPlayerStats, settleIndependentPlayerStats } from './independent-player-stats';

describe('independent player season statistics', () => {
  it('preserves separate club and year totals across transfers and archives only closing country', () => {
    const s = {
      clubs: { a: { name: 'A', country: 'x', league: 'l' }, b: { name: 'B', country: 'y', league: 'm' } },
      players: { p: { id: 'p', pos: 'GK', clubId: 'a', current: { apps: 2 } } },
      independentDomesticSeasons: { l: { year: 2028 }, m: { year: 2029 } },
    } as unknown as GameState;
    const f = { homeId: 'a', awayId: 'b', comp: 'c', result: { score: [1,0], ratings: { home: [{ playerId: 'p', goals: 0, assists: 1, rating: 8, minutes: 90 }], away: [] } } } as unknown as Fixture;
    recordIndependentPlayerStats(s, f);
    s.players.p.clubId = 'b';
    const second = { ...f, homeId: 'b', awayId: 'a' };
    recordIndependentPlayerStats(s, second);
    recordIndependentPlayerStats(s, { ...second, comp: 'friendly' });
    settleIndependentPlayerStats(s, 'x', 2028);
    expect(s.players.p.independentCareer).toEqual([{ country: 'x', year: 2028, clubId: 'a', club: 'A', apps: 1, goals: 0, assists: 1, ratingSum: 8, cleanSheets: 1, potm: 1 }]);
    expect(Object.values(s.players.p.independentStats!)).toHaveLength(1);
    expect(Object.values(s.players.p.independentStats!)[0].year).toBe(2029);
    expect(s.players.p.current.apps).toBe(2);
    settleIndependentPlayerStats(s, 'x', 2028);
    expect(s.players.p.independentCareer).toHaveLength(1);
    expect(JSON.parse(JSON.stringify(s)).players.p.independentCareer).toEqual(s.players.p.independentCareer);
  });
});

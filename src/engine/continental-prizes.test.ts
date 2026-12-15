import { describe, expect, it } from 'vitest';
import type { GameState } from './types';
import { settleContinentalPrizes } from './continental-prizes';
import { cupPrize } from './finance';
import { emptyLedger } from './finance';

function setup() {
  const cup = { winner: 'a', runnerUp: 'b', round: 1, alive: ['a'], exits: { a: 'Winners', b: 'Final', c: 'Group stage' } };
  return {
    year: 2026, matchday: 2, userClubId: 'a', ledger: emptyLedger(),
    comps: { tournament: { id: 'tournament', kind: 'continental', rank: 2 } },
    clubs: { a: { id: 'a', balance: 100 }, b: { id: 'b', balance: 200 }, c: { id: 'c', balance: 300 }, d: { id: 'd', balance: 400 } },
    calendar: [{ index: 1, date: '2029-06-01', entries: [{ comp: 'tournament', round: 'Final' }] }],
    fixtures: [{ id: 'f', comp: 'tournament', round: 'Final', matchday: 1, homeId: 'a', awayId: 'b', result: { score: [2,1] } }],
    cups: { tournament: cup },
    independentContinentalSeasons: { tournament: { year: 2028, finalizedYear: 2028 } },
    continentalCompetitionArchive: { tournament: { 2028: { year: 2028, competitionId: 'tournament', entrants: ['a','b','c'], state: structuredClone(cup) } } },
  } as unknown as GameState;
}

describe('independent continental prizes', () => {
  it('pays progression prizes to archived entrants and records the managed club income once', () => {
    const s = setup();
    const winner = cupPrize(s, 'tournament', 'Winners');
    const runner = cupPrize(s, 'tournament', 'Final');
    const group = cupPrize(s, 'tournament', 'Group stage');
    expect(settleContinentalPrizes(s, 'tournament')).toBe(true);
    expect(s.clubs.a.balance).toBe(100 + winner);
    expect(s.clubs.b.balance).toBe(200 + runner);
    expect(s.clubs.c.balance).toBe(300 + group);
    expect(s.clubs.d.balance).toBe(400);
    expect(s.ledger.income.prize).toBe(winner);
    expect(s.continentalPrizeSettlements?.tournament?.[2028]).toEqual({ a: winner, b: runner, c: group });
    const loaded = JSON.parse(JSON.stringify(s)) as GameState;
    expect(settleContinentalPrizes(loaded, 'tournament')).toBe(false);
    expect(loaded).toEqual(s);
  });
  it('rejects incomplete and invalid fields before paying anyone', () => {
    const s = setup();
    s.matchday = 1;
    expect(settleContinentalPrizes(s, 'tournament')).toBe(false);
    s.matchday = 2;
    s.continentalCompetitionArchive!.tournament[2028].entrants.push('missing');
    const before = JSON.stringify(s);
    expect(settleContinentalPrizes(s, 'tournament')).toBe(false);
    expect(JSON.stringify(s)).toBe(before);
  });
});

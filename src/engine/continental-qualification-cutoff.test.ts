import { describe, expect, it } from 'vitest';
import type { GameState } from './types';
import { continentalSourceYears, planContinentalQualificationAt } from './continental-qualification-cutoff';

function setup() {
  const league = (year: number, date: string, id: string, clubId: string) => ({
    year, standings: { [id]: [{ clubId, pos: 1 }] }, matches: [{ date }],
  });
  const cup = (year: number, date: string) => ({
    year, country: 'x', competitionId: 'cup-x', state: { winner: 'x1' }, matches: [{ date }],
  });
  return {
    world: {
      leagues: [{ id: 'a', country: 'x', tier: 1 }, { id: 'b', country: 'y', tier: 1 }],
      cups: [{ id: 'cup-x', country: 'x', main: true }],
      continental: [{ id: 'first', rank: 1, places: { x: 1, y: 1 }, cupWinners: true }],
    },
    clubs: { x1: { country: 'x' }, y1: { country: 'y' } },
    domesticCompetitionArchive: {
      x: { 2028: league(2028, '2029-05-20', 'a', 'x1'), 2029: league(2029, '2030-05-20', 'a', 'x1') },
      y: { 2029: league(2029, '2029-12-15', 'b', 'y1') },
    },
    domesticCupArchive: { 'cup-x': { 2028: cup(2028, '2029-06-01'), 2029: cup(2029, '2030-06-01') } },
  } as unknown as GameState;
}

describe('continental qualification cutoff', () => {
  it('selects different domestic years and excludes future league results', () => {
    const s = setup();
    const before = JSON.stringify(s);
    expect(continentalSourceYears(s, '2030-01-01')).toEqual({ x: 2028, y: 2029 });
    expect(planContinentalQualificationAt(s, '2030-01-01')?.entrants).toEqual({ first: ['x1', 'y1'] });
    expect(JSON.stringify(s)).toBe(before);
  });
  it('waits for the matching cup and includes the exact cutoff date', () => {
    const s = setup();
    expect(continentalSourceYears(s, '2030-05-31')).toEqual({ x: 2028, y: 2029 });
    expect(continentalSourceYears(s, '2030-06-01')).toEqual({ x: 2029, y: 2029 });
    delete s.domesticCupArchive!['cup-x'][2029];
    expect(continentalSourceYears(s, '2030-06-01')).toEqual({ x: 2028, y: 2029 });
  });
  it('rejects impossible dates, missing eligible archives and empty match history', () => {
    const s = setup();
    expect(continentalSourceYears(s, '2030-02-30')).toBeUndefined();
    expect(continentalSourceYears(s, '2029-12-14')).toBeUndefined();
    s.domesticCompetitionArchive!.y[2029].matches = [];
    expect(continentalSourceYears(s, '2030-06-01')).toBeUndefined();
  });
});

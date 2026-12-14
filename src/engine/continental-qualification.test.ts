import { describe, expect, it } from 'vitest';
import type { GameState } from './types';
import { planContinentalQualification } from './continental-qualification';

function setup() {
  return {
    world: {
      leagues: [{ id: 'a', country: 'x', tier: 1 }, { id: 'b', country: 'y', tier: 1 }],
      cups: [{ id: 'cup-x', country: 'x', main: true }],
      continental: [
        { id: 'second', rank: 2, places: { x: 2, y: 1 }, cupWinners: true },
        { id: 'first', rank: 1, places: { x: 1, y: 1 } },
      ],
    },
    clubs: { x1: { country: 'x' }, x2: { country: 'x' }, x3: { country: 'x' }, x4: { country: 'x' }, y1: { country: 'y' }, y2: { country: 'y' } },
    domesticCompetitionArchive: {
      x: { 2028: { year: 2028, standings: { a: ['x1', 'x2', 'x3'].map((clubId, i) => ({ clubId, pos: i + 1 })) } } },
      y: { 2029: { year: 2029, standings: { b: ['y1', 'y2'].map((clubId, i) => ({ clubId, pos: i + 1 })) } } },
    },
    domesticCupArchive: { 'cup-x': { 2028: { year: 2028, country: 'x', competitionId: 'cup-x', state: { winner: 'x4' } } } },
    qualified: { first: ['old'] },
  } as unknown as GameState;
}

describe('archived continental qualification', () => {
  it('allocates mixed domestic years by rank, including a lower-tier cup winner', () => {
    const s = setup();
    const before = JSON.stringify(s);
    expect(planContinentalQualification(s, { x: 2028, y: 2029 })).toEqual({
      sourceYears: { x: 2028, y: 2029 },
      entrants: { first: ['x1', 'y1'], second: ['x4', 'x2', 'y2'] },
    });
    expect(JSON.stringify(s)).toBe(before);
  });
  it('redistributes a cup place when the winner already qualified', () => {
    const s = setup();
    s.domesticCupArchive!['cup-x'][2028].state.winner = 'x1';
    expect(planContinentalQualification(s, { x: 2028, y: 2029 })?.entrants.second).toEqual(['x2', 'x3', 'y2']);
  });
  it('rejects missing source years, missing required cups and insufficient places', () => {
    const s = setup();
    expect(planContinentalQualification(s, { x: 2028 })).toBeUndefined();
    expect(planContinentalQualification(s, { x: 2029, y: 2029 })).toBeUndefined();
    const cup = s.domesticCupArchive;
    delete s.domesticCupArchive;
    expect(planContinentalQualification(s, { x: 2028, y: 2029 })).toBeUndefined();
    s.domesticCupArchive = cup;
    s.world.continental[0].places.y = 2;
    expect(planContinentalQualification(s, { x: 2028, y: 2029 })).toBeUndefined();
  });
});

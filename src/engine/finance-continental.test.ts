import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { continentalPerformanceBonus } from './finance';
import type { Fixture, MatchResult } from './types';

describe('continental performance revenue', () => {
  const fixture = (round: string, score?: [number, number]): Fixture => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    return { ...s.fixtures[0], round, result: score ? { score } as MatchResult : undefined };
  };
  it('rewards either winner in group and league phases', () => {
    expect(continentalPerformanceBonus(fixture('Group matchday 1', [2, 0]), 1)).toEqual([500000, 0]);
    expect(continentalPerformanceBonus(fixture('League phase 8', [0, 2]), 2)).toEqual([0, 250000]);
  });
  it('rewards both clubs for draws and scales by competition rank', () => {
    expect(continentalPerformanceBonus(fixture('League phase 2', [1, 1]), 1)).toEqual([150000, 150000]);
    expect(continentalPerformanceBonus(fixture('Group matchday 3', [0, 0]), 3)).toEqual([50000, 50000]);
  });
  it('excludes unplayed and knockout fixtures', () => {
    expect(continentalPerformanceBonus(fixture('League phase 1'), 1)).toEqual([0, 0]);
    expect(continentalPerformanceBonus(fixture('Quarter-final', [2, 1]), 1)).toEqual([0, 0]);
    expect(continentalPerformanceBonus(fixture('Knockout play-off', [1, 1]), 1)).toEqual([0, 0]);
  });
});

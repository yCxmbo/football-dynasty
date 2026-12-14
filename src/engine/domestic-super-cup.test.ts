import { describe, expect, it } from 'vitest';
import { planDomesticSuperCup } from './domestic-super-cup';
import type { GameState } from './types';

function setup() {
  return {
    year: 2030,
    world: { leagues: [{ id: 'l', country: 'x', tier: 1 }], cups: [{ id: 'c', country: 'x', main: true }] },
    comps: { 'sc-x': { id: 'sc-x', kind: 'super', country: 'x' } },
    clubs: { a: { country: 'x' }, b: { country: 'x' }, c: { country: 'x' }, d: { country: 'y' } },
    domesticCompetitionArchive: { x: { 2028: { year: 2028, champions: { l: 'b' }, standings: { l: [{ clubId: 'a', pos: 1 }, { clubId: 'b', pos: 2 }, { clubId: 'c', pos: 3 }] } } } },
    domesticCupArchive: { c: { 2028: { year: 2028, competitionId: 'c', country: 'x', state: { winner: 'c' } } } },
  } as unknown as GameState;
}

describe('archived domestic Super Cup qualification', () => {
  it('uses the actual league champion and archived cup winner from the same year', () => {
    const s = setup();
    const before = JSON.stringify(s);
    expect(planDomesticSuperCup(s, 'x', 2028)).toEqual({ competitionId: 'sc-x', country: 'x', sourceYear: 2028, year: 2029, entrants: ['b', 'c'] });
    expect(JSON.stringify(s)).toBe(before);
  });
  it('selects the highest other league finisher for a double winner', () => {
    const s = setup();
    s.domesticCupArchive!.c[2028].state.winner = 'b';
    expect(planDomesticSuperCup(s, 'x', 2028)?.entrants).toEqual(['b', 'a']);
  });
  it('rejects missing years, incomplete cup archives and foreign winners', () => {
    const s = setup();
    expect(planDomesticSuperCup(s, 'x', 2029)).toBeUndefined();
    s.domesticCupArchive!.c[2028].state.winner = 'd';
    expect(planDomesticSuperCup(s, 'x', 2028)).toBeUndefined();
    delete s.domesticCupArchive;
    expect(planDomesticSuperCup(s, 'x', 2028)).toBeUndefined();
    s.world.cups = [];
    expect(planDomesticSuperCup(s, 'x', 2028)?.entrants).toEqual(['b', 'a']);
  });
});

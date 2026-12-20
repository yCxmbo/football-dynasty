import { describe, expect, it } from 'vitest';
import type { GameState, Player } from './types';
import { assessAISale } from './ai-sale-policy';

const player = (id: string, values: Partial<Player> = {}) => ({
  id, clubId: 'a', squad: 'First team', pos: 'CB', age: 25, ability: 110, potential: 115, wage: 1000, contractEnd: 2029, ...values,
} as Player);

function fixture() {
  const s = { year: 2026, experimentalIndependentRollover: true, clubs: { a: {
    id: 'a', country: 'eng', league: 'eng1', balance: 1000000, wageBudget: 40000,
  } }, independentDomesticSeasons: { eng1: { year: 2026 } } } as unknown as GameState;
  const filler = Array.from({ length: 20 }, (_, i) => player('f' + i, { pos: 'CM' }));
  const veteran = player('old', { age: 31, wage: 3000 });
  const cover = [player('c1'), player('c2'), player('c3')];
  return { s, filler, veteran, cover };
}

describe('AI sale policy', () => {
  it('encourages sales of surplus declining veterans with capable younger cover', () => {
    const { s, filler, veteran, cover } = fixture();
    const sale = assessAISale(s, veteran, [veteran, ...filler, ...cover]);
    expect(sale.stance).toBe('available');
    expect(sale.feeFactor).toBeLessThan(1);
  });
  it('protects minimum depth even for listed or expiring players', () => {
    const { s, filler, veteran, cover } = fixture();
    veteran.contractEnd = 2026;
    expect(assessAISale(s, veteran, [veteran, ...filler], true).stance).toBe('blocked');
    veteran.pos = 'GK'; cover[0].pos = 'GK';
    expect(assessAISale(s, veteran, [veteran, ...filler, cover[0]], true).stance).toBe('blocked');
    expect(assessAISale(s, veteran, [veteran, ...filler.slice(0, 10), ...cover], true).stance).toBe('blocked');
  });
  it('protects young high-upside players and irreplaceable starters', () => {
    const { s, filler, veteran, cover } = fixture();
    veteran.age = 21; veteran.potential = 145;
    expect(assessAISale(s, veteran, [veteran, ...filler, ...cover]).stance).toBe('reluctant');
    veteran.age = 27; veteran.ability = 160;
    expect(assessAISale(s, veteran, [veteran, ...filler, ...cover]).stance).toBe('reluctant');
  });
  it('does not count precontracts or announced retirements as future cover', () => {
    const { s, filler, veteran, cover } = fixture();
    cover[0].preContract = 'b';
    cover[1].retirementPlan = { clubId: 'a', country: 'eng', season: 2026, announcedOn: '2026-08-01' };
    expect(assessAISale(s, veteran, [veteran, ...filler, ...cover.slice(0, 2)]).stance).toBe('blocked');
    expect(assessAISale(s, cover[1], [veteran, ...filler, ...cover]).stance).toBe('blocked');
  });
});

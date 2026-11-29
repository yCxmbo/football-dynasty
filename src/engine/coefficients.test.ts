import { describe, expect, it } from 'vitest';
import { realWorld } from '../data/real';
import { builtinWorld } from './builtin';
import { ensureCoefficients, movement, ranking, seasonPoints, SEASONS, total, updateCoefficients } from './coefficients';
import { qualifiers } from './competitions';
import { newGame, playMatchday, seasonOver, startNewSeason } from './game';

const real = () => newGame({ seed: 77, userClubId: 'eng-everton', managerName: 'T', currency: 'EUR', world: realWorld(), source: 'real' });
const ucl = (s: ReturnType<typeof real>) => s.world.continental.find((k) => k.id === 'ucl')!;
const sum = (o: Record<string, number>) => Object.values(o).reduce((a, x) => a + x, 0);

describe('country coefficients', () => {
  it('a new world starts with a past in line with its places', () => {
    const s = real();
    const co = ensureCoefficients(s);
    expect(co.eng).toHaveLength(SEASONS - 1);
    expect(total(co.eng)).toBeGreaterThan(total(co.fra));
    expect(total(co.fra)).toBeGreaterThan(total(co.sco));
    // the ranking matches today's places: no country is owed a place
    const order = ranking(s, Object.keys(ucl(s).places), ucl(s).places);
    const places = order.map((c) => ucl(s).places[c]);
    expect(places).toEqual([...places].sort((a, b) => b - a));
  });

  it('places follow the ranking: one place moves a season, the total stays the same', () => {
    const s = real();
    const before = { ...ucl(s).places };
    // Portugal have been flying, France struggling
    s.coefficients!.por = [16, 16, 16, 16];
    s.coefficients!.fra = [6, 6, 6, 6];
    const moves = updateCoefficients(s);
    const m = moves.find((x) => x.comp === 'ucl')!;
    expect(m).toMatchObject({ up: 'por', down: 'fra' });
    expect(ucl(s).places.por).toBe(before.por + 1);
    expect(ucl(s).places.fra).toBe(before.fra - 1);
    expect(sum(ucl(s).places)).toBe(sum(before));
    expect(moves.filter((x) => x.comp === 'ucl')).toHaveLength(1);
    expect(s.coefficients!.por).toHaveLength(SEASONS);
    // next season's qualifiers use the new places
    const q = qualifiers(s, true);
    expect(q.ucl.filter((id) => s.clubs[id].country === 'por')).toHaveLength(before.por + 1);
    expect(q.ucl.filter((id) => s.clubs[id].country === 'fra')).toHaveLength(before.fra - 1);
  });

  it('two countries with equal places never trade them', () => {
    const s = real();
    s.coefficients!.bra = [20, 20, 20, 20];
    s.coefficients!.arg = [1, 1, 1, 1];
    updateCoefficients(s);
    const lib = s.world.continental.find((k) => k.id === 'lib')!;
    expect(lib.places).toMatchObject({ bra: 6, arg: 6 });
  });

  it('a season of continental football earns points, and the turn of the season records them', () => {
    const w = builtinWorld();
    const s = newGame({ seed: 5, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
    for (let guard = 0; !seasonOver(s) && !s.career?.sacked && guard < 500; guard++) playMatchday(s);
    const pts = seasonPoints(s);
    const cc1 = s.world.continental.find((k) => k.rank === 1)!;
    for (const c of Object.keys(cc1.places)) expect(pts[c]).toBeGreaterThan(0);
    // per club, a season's points are in a sensible range (6 group games, a few knockout rounds)
    for (const v of Object.values(pts)) expect(v).toBeLessThan(40);
    const placesBefore = sum(cc1.places);
    s.coefficients!.fra = [40, 40, 40, 40]; // France have dominated: they take a place
    startNewSeason(s);
    const cc = s.world.continental.find((k) => k.rank === 1)!;
    expect(cc.places.fra).toBe(4);
    expect(s.coefMoves?.[0]?.up).toBe('fra');
    expect(movement(s, 'fra')).toBe('up');
    expect(s.inbox.some((m) => /France take a .* place from/.test(m.subject))).toBe(true);
    expect(s.coefficients![Object.keys(cc1.places)[0]]).toHaveLength(SEASONS);
    expect(sum(s.world.continental.find((k) => k.rank === 1)!.places)).toBe(placesBefore);
  });
});

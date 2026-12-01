import { describe, expect, it } from 'vitest';
import { newGame, squadOf } from './game';
import { judge, starScale } from './judging';
import { marketPool } from './market';
import { defaultPaCode, isPaCode, PA_CODES, paRange, potentialFor, rollPotential } from './potential';
import { createRng } from './rng';
import { askingPrice, expectedRole, makeOffer, wageDemand, type OfferTerms } from './transfers';
import type { GameState, Player } from './types';
import { justSigned, marketValue, valueNotes } from './valuation';
import { validateWorld } from './worlddef';

const game = () => newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
const someone = (s: GameState) => squadOf(s, 'bla').filter((p) => p.squad === 'First team').sort((a, b) => a.ability - b.ability)[5];
const like = (p: Player, over: Partial<Player>): Player => ({ ...p, ...over });
function terms(s: GameState, p: Player, over: Partial<OfferTerms> = {}): OfferTerms {
  return { fee: askingPrice(s, p) * 2, upfront: 100, months: 0, appearanceFee: 0, goalBonus: 0, sellOn: 0, wage: wageDemand(s, p) * 2, years: 3, signingBonus: 0, releaseClause: 0, agentFee: 0, role: expectedRole(s, p), contractType: 'full-time', ...over };
}

describe('market value', () => {
  it('rises with years left on the contract', () => {
    const s = game(), p = like(someone(s), { age: 25 });
    const v = [0, 1, 2, 3, 4].map((y) => marketValue(s, like(p, { contractEnd: s.year + y })));
    for (let i = 1; i < v.length; i++) expect(v[i]).toBeGreaterThan(v[i - 1]);
    expect(v[0]).toBeLessThan(v[3] * 0.6); // an expiring contract is a bargain
  });
  it('rises with potential for a young player, not for a veteran', () => {
    const s = game(), p = like(someone(s), { age: 19, ability: 120, contractEnd: s.year + 3 });
    expect(marketValue(s, like(p, { potential: 175 }))).toBeGreaterThan(marketValue(s, like(p, { potential: 125 })) * 1.8);
    const old = like(p, { age: 31 });
    expect(marketValue(s, like(old, { potential: 175 }))).toBe(marketValue(s, like(old, { potential: 125 })));
  });
  it('falls past the peak age, and for goalkeepers, poor form and long injuries', () => {
    const s = game(), p = like(someone(s), { age: 26, contractEnd: s.year + 3, potential: someone(s).ability });
    expect(marketValue(s, like(p, { age: 33 }))).toBeLessThan(marketValue(s, p) * 0.6);
    expect(marketValue(s, like(p, { pos: 'GK' }))).toBeLessThan(marketValue(s, like(p, { pos: 'CB' })));
    const form = (r: number) => like(p, { career: [{ season: '2025/26', club: 'x', apps: 30, goals: 0, rating: r }] });
    expect(marketValue(s, form(7.4))).toBeGreaterThan(marketValue(s, form(6.6)));
    expect(marketValue(s, form(6.0))).toBeLessThan(marketValue(s, form(6.6)));
    expect(marketValue(s, like(p, { injuredFor: 20 }))).toBeLessThan(marketValue(s, p));
  });
  it('is explained on the profile', () => {
    const s = game(), p = like(someone(s), { contractEnd: s.year, age: 20, potential: 190 });
    const keys = valueNotes(s, p).map(([k]) => k);
    expect(keys).toContain('Contract ends this summer');
    expect(keys).toContain('High potential');
  });
});

describe('players who have just moved', () => {
  it('are not for sale this season, unless his release clause is paid', () => {
    const s = game(), p = someone(s);
    p.joined = s.year;
    expect(justSigned(s, p)).toBe(true);
    const r = makeOffer(s, p.id, terms(s, p));
    expect(r.status).toBe('rejected');
    expect(r.message).toMatch(/won't sell him until next summer/);
    p.releaseClause = askingPrice(s, p);
    const paid = makeOffer(s, p.id, terms(s, p, { fee: p.releaseClause }));
    expect(paid.message ?? '').not.toMatch(/won't sell him/);
  });
  it('are left alone by the computer clubs, and can be bought again next season', () => {
    const s = game();
    const p = marketPool(s)[0];
    p.joined = s.year;
    expect(marketPool(s).includes(p)).toBe(false);
    p.joined = s.year - 1;
    expect(marketPool(s).includes(p)).toBe(true);
  });
});

describe('potential ability, Football Manager style', () => {
  it('negative codes stand for ranges', () => {
    expect(paRange(-10)).toEqual([170, 200]);
    expect(paRange(-95)).toEqual([160, 190]);
    expect(paRange(-85)).toEqual([140, 170]);
    expect(paRange(-9)).toEqual([150, 180]);
    expect(paRange(-5)).toEqual([70, 100]);
    expect(paRange(-15)).toEqual([1, 30]);
    expect(paRange(-1)).toEqual([1, 20]);
    expect(PA_CODES).toHaveLength(19);
    expect(isPaCode(-85)).toBe(true);
    expect(isPaCode(-12)).toBe(false);
  });
  it('a code rolls a different potential in each save, inside its range and never below current ability', () => {
    const rolls = new Set<number>();
    for (let seed = 1; seed <= 60; seed++) {
      const pa = rollPotential(createRng(seed), -85, 120);
      expect(pa).toBeGreaterThanOrEqual(140); expect(pa).toBeLessThanOrEqual(170);
      rolls.add(pa);
    }
    expect(rolls.size).toBeGreaterThan(10);
    expect(rollPotential(createRng(3), -5, 150)).toBe(150);
  });
  it('a fixed potential stays fixed; no potential gives a range from age and ability', () => {
    expect(potentialFor(createRng(1), 120, 19, 160)).toBe(160);
    expect(potentialFor(createRng(1), 120, 30)).toBe(120);
    const [lo, hi] = paRange(defaultPaCode(120, 18));
    expect(lo).toBeLessThanOrEqual(155); expect(hi).toBeGreaterThanOrEqual(155);
  });
  it('world files may use the codes, and are told when a code is wrong', () => {
    const base = { format: 'football-dynasty-world', version: 1, countries: [{ id: 'aa', name: 'A' }], leagues: [{ id: 'l1', name: 'L', country: 'aa', tier: 1, clubs: 2 }], cups: [], continental: [],
      clubs: [{ id: 'c1', name: 'One', league: 'l1', country: 'aa', reputation: 50 }, { id: 'c2', name: 'Two', league: 'l1', country: 'aa', reputation: 50 }] };
    const errs = (potential: number) => validateWorld({ ...base, players: [{ name: 'Kid', club: 'c1', pos: 'ST', age: 17, ability: 90, potential }] }).errors.filter((e) => /potential/.test(e));
    expect(errs(-85)).toEqual([]);
    expect(errs(-12)[0]).toMatch(/negative potential must be one of/);
  });
});

describe('stars, as your staff see them', () => {
  it('five stars is your best players\' level, so the same player rates lower at a stronger club', () => {
    const s = game();
    const sc = starScale(s);
    const best = squadOf(s, s.userClubId).filter((p) => p.squad === 'First team').map((p) => p.ability).sort((a, b) => b - a);
    expect(sc.high).toBe(Math.round((best[0] + best[1] + best[2]) / 3));
    expect(sc.high - sc.low).toBe(95);
    for (const p of squadOf(s, s.userClubId)) p.ability += 30; // the squad gets much stronger
    expect(starScale(s).high).toBe(sc.high + 30);
  });
  it('your players\' ability is known; potential is your coaches\' estimate, closer with better staff', () => {
    const s = game();
    const mine = squadOf(s, s.userClubId).filter((p) => p.squad === 'First team');
    const off = (rating: number) => {
      s.staff = { ...(s.staff ?? {}), coach: { id: 'c' + rating, name: 'C', nationality: 'ENG', age: 50, role: 'coach', rating, wage: 1000 } };
      return mine.reduce((a, p) => a + Math.abs(judge(s, p).pa - p.potential), 0) / mine.length;
    };
    for (const p of mine) expect(judge(s, p).ca).toBe(p.ability);
    expect(off(20)).toBe(0);
    expect(off(5)).toBeGreaterThan(off(15));
  });
  it('other players are scouts\' estimates that close in as knowledge grows', () => {
    const s = game();
    const them = squadOf(s, 'bla');
    const off = (k: number) => { for (const p of them) s.knowledge[p.id] = k; return them.reduce((a, p) => a + Math.abs(judge(s, p).ca - p.ability) + Math.abs(judge(s, p).pa - p.potential), 0); };
    expect(off(100)).toBeLessThan(off(30));
    for (const p of them) { const j = judge(s, p); expect(j.pa).toBeGreaterThanOrEqual(j.ca); }
  });
});

import { describe, expect, it } from 'vitest';
import { realWorld } from '../data/real';
import { newGame } from './game';
import { noteJoined, squadOf } from './index';
import { pickLineup } from './match';
import { autoList, canPlay, checkList, clubTrained, countryTrained, eligibleBench, eligibleEleven, freezeLists, isDomestic, isEU, isFree, listFor, registrationWarning, REAL_RULES, rulesFor, setList } from './registration';
import type { GameState } from './types';

const game = () => newGame({ seed: 7, userClubId: 'eng-everton', managerName: 'T', currency: 'EUR', world: realWorld(), source: 'real' });
const clubIn = (s: GameState, league: string) => Object.values(s.clubs).filter((c) => c.league === league).sort((a, b) => b.reputation - a.reputation)[0].id;

describe('squad registration', () => {
  it('every real league with a list gets a valid best list for every club', () => {
    const s = game();
    for (const league of ['eng1', 'eng2', 'esp1', 'ita1', 'fra1', 'tur1', 'ksa1', 'usa1', 'arg1']) {
      const r = rulesFor(s, league)!;
      expect(r, league).toEqual(REAL_RULES[league]);
      for (const c of Object.values(s.clubs).filter((x) => x.league === league).slice(0, 6)) {
        const ids = autoList(s, c.id, r);
        expect(checkList(s, c.id, r, ids).ok, `${league} ${c.id}`).toBe(true);
        if (r.max) expect(ids.length).toBeLessThanOrEqual(r.max);
      }
    }
  });

  it('the Premier League: 25 aged 21+, at most 17 not homegrown, under-21s free', () => {
    const s = game();
    const r = rulesFor(s, 'eng1')!;
    const ids = autoList(s, 'eng-everton', r);
    const ps = ids.map((id) => s.players[id]);
    expect(ps.every((p) => p.age >= 21)).toBe(true);
    expect(ps.filter((p) => !countryTrained(s, p, 'eng') && !clubTrained(s, p, 'eng-everton')).length).toBeLessThanOrEqual(17);
    const young = squadOf(s, 'eng-everton').find((p) => p.age < 21);
    if (young) expect(isFree(s, young, r, 'eng-everton')).toBe(true);
  });

  it('LaLiga keeps to three non-EU players; Serie A frees under-22s and needs four club-trained in the kept places', () => {
    const s = game();
    const esp = clubIn(s, 'esp1');
    const ids = autoList(s, esp, rulesFor(s, 'esp1')!);
    expect(ids.map((id) => s.players[id]).filter((p) => !isEU(p) && !isDomestic(p, 'esp')).length).toBeLessThanOrEqual(3);
    const ita = rulesFor(s, 'ita1')!;
    expect(ita.youthAge).toBe(22); expect(ita.clubMin).toBe(4);
  });

  it('training history: counted seasons decide homegrown and club-trained; List B for UEFA', () => {
    const s = game();
    const p = squadOf(s, 'eng-everton').find((x) => !isDomestic(x, 'eng'))!;
    p.trained = { 'eng-everton': 3, '@eng': 3 };
    expect(clubTrained(s, p, 'eng-everton')).toBe(true);
    expect(countryTrained(s, p, 'eng')).toBe(true);
    p.trained = {};
    expect(clubTrained(s, p, 'eng-everton')).toBe(false);
    const ucl = REAL_RULES.ucl;
    const kid = { ...p, age: 19, trained: { 'eng-everton': 2 } };
    expect(isFree(s, kid, ucl, 'eng-everton')).toBe(true);
    expect(isFree(s, { ...kid, trained: { 'eng-everton': 1 } }, ucl, 'eng-everton')).toBe(false);
  });

  it('a player not registered never plays: he is swapped out of the eleven and off the bench', () => {
    const s = game();
    const squad = squadOf(s, 'eng-everton');
    const xi = pickLineup(squad, '4-3-3');
    const star = xi.map((id) => s.players[id]).filter((p) => p.age >= 21).sort((a, b) => b.ability - a.ability)[0];
    setList(s, 'eng1', 'eng-everton', (listFor(s, 'eng1', 'eng-everton') ?? []).filter((id) => id !== star.id));
    expect(canPlay(s, star, 'eng1')).toBe(false);
    expect(canPlay(s, star, 'eng-facup')).toBe(true); // cups have no list
    const out = eligibleEleven(s, 'eng-everton', 'eng1', xi, '4-3-3');
    expect(out).not.toContain(star.id);
    expect(out).toHaveLength(11);
    expect(eligibleBench(s, 'eng-everton', 'eng1', out, [star])).toEqual([]);
  });

  it('on-pitch and matchday limits on foreign players hold (Saudi Pro League, Brasileirão)', () => {
    const s = game();
    const ksa = clubIn(s, 'ksa1');
    const xi = eligibleEleven(s, ksa, 'ksa1', pickLineup(squadOf(s, ksa), '4-3-3'), '4-3-3');
    expect(xi.filter((id) => !isDomestic(s.players[id], 'ksa')).length).toBeLessThanOrEqual(8);
    const bra = clubIn(s, 'bra1');
    const bxi = eligibleEleven(s, bra, 'bra1', pickLineup(squadOf(s, bra), '4-3-3'), '4-3-3');
    const bench = eligibleBench(s, bra, 'bra1', bxi, squadOf(s, bra).filter((p) => !bxi.includes(p.id)));
    expect([...bxi.map((id) => s.players[id]), ...bench].filter((p) => !isDomestic(p, 'bra')).length).toBeLessThanOrEqual(9);
  });

  it('after the list is frozen, a new signing is not registered until the next window; a warning shows before signing', () => {
    const s = game();
    freezeLists(s, 'eng-everton');
    const newcomer = Object.values(s.players).find((p) => p.clubId !== 'eng-everton' && p.age >= 24 && p.squad === 'First team' && s.clubs[p.clubId]?.league === 'esp1')!;
    newcomer.clubId = 'eng-everton'; noteJoined(s, newcomer);
    expect(canPlay(s, newcomer, 'eng1')).toBe(false);
    // a full list (25) gives a warning for any senior signing
    const full = (listFor(s, 'eng1', 'eng-everton') ?? []).length >= 25;
    if (full) expect(registrationWarning(s, Object.values(s.players).find((p) => p.clubId !== 'eng-everton' && p.age >= 24)!)).toMatch(/full/);
  });
});

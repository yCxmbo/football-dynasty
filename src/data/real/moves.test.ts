import { describe, expect, it } from 'vitest';
import { REAL_COUNTRIES, realWorld, SEASON_PROBLEMS } from './index';
import { LOANS, SALES } from './season2026';
import { newGame } from '../../engine/game';
import { returnLoans } from '../../engine/loans';
import { answer } from '../../engine/media';
import { managers } from '../../engine/managers';
import { pName } from '../../engine/namesakes';
import { createLive } from '../../engine/live';
import { costRatio } from '../../engine/rules';
import { payAppearanceBonus } from '../../engine/bonuses';
import { merchandisePerWeek, sponsorshipPerWeek } from '../../engine/finance';

describe('real world 2026/27', () => {
  const w = realWorld();
  const players = w.players ?? [];
  it('applies every change it lists (names and clubs all known)', () => {
    expect(SEASON_PROBLEMS).toEqual([]);
  });
  it('gives named players their real contracts where public reports have them', () => {
    const saka = players.find((p) => p.name === 'Bukayo Saka')!;
    expect([saka.wage, saka.contractEnd]).toEqual([359_200, 2030]); // £300,000 a week to June 2030 (SalaryLeaks)
    const s = newGame({ seed: 1, userClubId: 'eng-arsenal', managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
    const p = Object.values(s.players).find((x) => x.name === 'Bukayo Saka')!;
    expect([p.wage, p.contractEnd]).toEqual([359_200, 2029]); // the game's contractEnd is the season it ends: 2029/30
    expect(p.bonus).toBe(4_670_000); // £3.9M a year on top
    const cubarsi = Object.values(s.players).find((x) => x.name === 'Pau Cubarsí')!;
    expect(cubarsi.releaseClause).toBe(500_000_000); // Wikipedia: a 500 million euro buyout clause
    // appearance bonuses: 1/30 of the yearly bonus a game, from the club's balance, never more than the yearly sum
    const before = s.clubs['eng-arsenal'].balance;
    for (let i = 0; i < 40; i++) payAppearanceBonus(s, p);
    expect(before - s.clubs['eng-arsenal'].balance).toBe(4_670_000);
    expect(s.ledger.expenses.wages).toBe(4_670_000);
    // the Money League clubs earn their real commercial revenue: Real Madrid 593.6M a year
    expect(Math.abs((sponsorshipPerWeek(s.clubs['esp-realmadrid']) + merchandisePerWeek(s.clubs['esp-realmadrid'])) * 52 - 593_600_000)).toBeLessThan(100_000);
    // with real wages, the elite's commercial income and the Saudi owners' money keep them within the spending limit
    for (const id of ['esp-realmadrid', 'eng-mancity', 'eng-arsenal', 'ger-bayern', 'fra-psg', 'ksa-nassr', 'ksa-hilal']) {
      expect([id, costRatio(s, id).ratio < costRatio(s, id).limit]).toEqual([id, true]);
    }
    // and every other club starts within it too (estimated income carries real wage bills and reserve sides), bar
    // Fenerbahçe, whose real revenue doesn't cover its wages
    const over = Object.values(s.clubs).filter((c) => c.league && costRatio(s, c.id).ratio > costRatio(s, c.id).limit).map((c) => c.id);
    expect(over).toEqual(['tur-fenerbahce']);
  });
  it('starts in 2026/27', () => {
    expect(w.startYear).toBe(2026);
  });
  it('has every league at its real 2026/27 size (Belgium 18 and 15, Argentina 30; the rest unchanged)', () => {
    const real: Record<string, number> = { bel1: 18, bel2: 15, arg1: 30, arg2: 20 };
    for (const k of REAL_COUNTRIES) for (const l of k.leagues) {
      expect([l.id, w.clubs.filter((c) => c.league === l.id).length]).toEqual([l.id, real[l.id] ?? l.clubs.length]);
    }
    expect((w.leagues.find((l) => l.id === 'arg1')?.zones as string[][]).map((z) => z.length)).toEqual([15, 15]);
  });
  it('has no player twice and no player at a missing club', () => {
    const keys = players.map((p) => `${p.name}|${p.nationality}`);
    expect(keys.length).toBe(new Set(keys).size);
    const ids = new Set(w.clubs.map((c) => c.id));
    expect(players.filter((p) => !ids.has(p.club))).toEqual([]);
  });
  it('puts loanees at the loan club, marked with their parent club', () => {
    for (const [name, from, to] of LOANS) {
      const m = /^(.*) \(([A-Z]{3})\)$/.exec(name); // "Nico González (ESP)": one of two players with that name
      const p = players.find((x) => x.name === (m ? m[1] : name) && (!m || x.nationality === m[2]));
      if (to === null) { expect(p).toBeUndefined(); continue; }
      expect(p && [p.club, p.loanFrom]).toEqual([to, from]);
    }
  });
  it('puts sold players at their new clubs', () => {
    for (const [name, to] of SALES) {
      const m = /^(.*) \(([A-Z]{3})\)$/.exec(name); // "Nico González (ESP)": one of two players with that name
      const p = players.find((x) => x.name === (m ? m[1] : name) && (!m || x.nationality === m[2]));
      if (to === null) expect(p).toBeUndefined(); else if (!LOANS.some(([n]) => n === name)) expect(p?.club).toBe(to);
    }
  });

  it('starts a career with real loans whose clauses decide where they go in the summer', () => {
    const s = newGame({ seed: 3, userClubId: 'ita-juventus', managerName: 'T', currency: 'EUR', world: w, source: 'real' });
    expect(s.year).toBe(2026);
    const by = (n: string) => Object.values(s.players).find((p) => p.name === n)!;
    const [nwaneri, kean, danso, ugo, sarr, amoura, vicario] = ['Ethan Nwaneri', 'Moise Kean', 'Kevin Danso', 'Lesley Ugochukwu', 'Pape Matar Sarr', 'Mohamed Amoura', 'Guglielmo Vicario'].map(by);
    expect([nwaneri.clubId, nwaneri.loan?.from]).toEqual(['ger-dortmund', 'eng-arsenal']);
    expect([kean.loan?.obligation, danso.loan?.obligation, ugo.loan?.obligation, amoura.loan?.option]).toEqual([true, { staysUp: true }, { apps: 25 }, { fee: 20_000_000 }]);
    // a season's lines: Ugochukwu played 30 games, Sarr hardly any
    const line = (p: typeof kean, apps: number) => p.career.unshift({ season: '2026/27', club: s.clubs[p.clubId].name, apps, goals: 0, rating: 6.9 });
    line(ugo, 30); line(sarr, 3); line(amoura, 2);
    const deals = s.records?.deals?.length ?? 0, balance = s.clubs['ita-juventus'].balance;
    returnLoans(s, (id) => id === 'nobody');
    expect([nwaneri.clubId, kean.clubId, danso.clubId, ugo.clubId, sarr.clubId, amoura.clubId]).toEqual(['eng-arsenal', 'ita-como', 'eng-sunderland', 'tur-galatasaray', 'eng-tottenham', 'ger-wolfsburg']);
    expect(s.records?.deals?.length ?? 0).toBe(deals + 4); // Kean, Lenglet, Danso, Ugochukwu; Balerdi, Giménez and Garnacho missed their targets (no games)
    // you borrowed Vicario with an option: he goes back, and you choose
    expect(vicario.clubId).toBe('eng-tottenham');
    const m = s.inbox.find((x) => x.choice?.kind === 'option' && x.choice.question === vicario.id)!;
    expect(m).toBeTruthy();
    expect(answer(s, m.id, 0)).toMatch(/signs permanently/);
    expect([vicario.clubId, s.clubs['ita-juventus'].balance]).toEqual(['ita-juventus', balance - 8_000_000]);
  });
  it('keeps players who share a name, and tags them on screen', () => {
    const suarez = players.filter((p) => p.name === 'Luis Suárez').map((p) => [p.nationality, p.club]).sort();
    expect(suarez).toEqual([['COL', 'por-sporting'], ['URU', 'usa-miami']]);
    const s = newGame({ seed: 2, userClubId: 'usa-miami', managerName: 'T', currency: 'USD', world: w, source: 'real' });
    const ours = Object.values(s.players).find((p) => p.name === 'Luis Suárez' && p.clubId === 'usa-miami')!;
    expect(pName(ours)).toBe('Luis Suárez (URU)');
    expect(pName(Object.values(s.players).find((p) => p.name === 'Lionel Messi')!)).toBe('Lionel Messi');
    // in a match with both, commentary and the report tell them apart; otherwise the plain name
    const col = Object.values(s.players).find((p) => p.name === 'Luis Suárez' && p.nationality === 'COL')!;
    const xi = (p: typeof ours) => [p, ...Object.values(s.players).filter((q) => q.clubId === p.clubId && q !== p).slice(0, 10)];
    const both = createLive(1, { xi: xi(ours), bench: [], formation: '4-3-3', name: 'A' }, { xi: xi(col), bench: [], formation: '4-3-3', name: 'B' }, 'Ground');
    expect([both.players[ours.id].name, both.players[col.id].name]).toEqual(['Luis Suárez (URU)', 'Luis Suárez (COL)']);
    const one = createLive(1, { xi: xi(ours), bench: [], formation: '4-3-3', name: 'A' }, { xi: xi(Object.values(s.players).find((p) => p.name === 'Lionel Messi')!), bench: [], formation: '4-3-3', name: 'B' }, 'Ground');
    expect(one.players[ours.id].name).toBe('Luis Suárez');
  });

  it('gives AI clubs their real 2026/27 head coaches', () => {
    const s = newGame({ seed: 4, userClubId: 'eng-arsenal', managerName: 'T', currency: 'GBP', world: w, source: 'real' });
    const m = managers(s);
    const coach = (id: string) => m.all[m.byClub[id]];
    expect([coach('esp-realmadrid').name, coach('esp-realmadrid').nation]).toEqual(['José Mourinho', 'POR']);
    expect(coach('ger-bayern').name).toBe('Vincent Kompany');
    expect(m.byClub['eng-arsenal']).toBeUndefined(); // that's you
    expect(Object.values(s.clubs).some((c) => c.coach)).toBe(false); // used once, not kept in the save
  });

  it('gives every top-flight club its real young players, and at least three under-21s', () => {
    const s = newGame({ seed: 5, userClubId: 'eng-ipswich', managerName: 'T', currency: 'GBP', world: w, source: 'real' });
    const top = new Set(w.leagues.filter((l) => l.tier === 1).map((l) => l.id));
    const named = (id: string) => players.filter((p) => p.club === id && p.age <= 21).map((p) => p.name);
    expect(named('usa-miami').length).toBeGreaterThanOrEqual(3);
    expect(named('eng-arsenal')).toContain('Max Dowman');
    expect(named('esp-barcelona')).toContain('Marc Bernal');
    for (const c of Object.values(s.clubs)) if (top.has(c.league ?? '')) {
      const young = Object.values(s.players).filter((p) => p.clubId === c.id && p.squad === 'First team' && p.age <= 21).length;
      expect([c.id, young >= 3]).toEqual([c.id, true]);
    }
    // your own club keeps full youth squads next to any named teenager
    for (const sq of ['U21', 'U18']) expect(Object.values(s.players).filter((p) => p.clubId === 'eng-ipswich' && p.squad === sq).length).toBeGreaterThanOrEqual(9);
  });

  it('starts the continental competitions with the real 2026/27 entrants', () => {
    const s = newGame({ seed: 5, userClubId: 'eng-brentford', managerName: 'T', currency: 'GBP', world: w, source: 'real' });
    const q = s.qualified;
    expect(q.ucl).toEqual(expect.arrayContaining(['eng-liverpool', 'eng-arsenal', 'eng-astonvilla', 'fra-psg', 'fra-lens', 'esp-betis', 'ita-como']));
    expect(q.ucl).not.toContain('eng-chelsea'); // Chelsea aren't in the 2026–27 Champions League
    expect(q.lib).toContain('bra-mirassol');
    expect(q.acl.filter((id) => id.startsWith('ksa-')).sort()).toEqual(['ksa-ahli', 'ksa-hilal', 'ksa-nassr', 'ksa-qadsiah']); // the first four of the five real Saudi entrants (the game has four places)
  });
});

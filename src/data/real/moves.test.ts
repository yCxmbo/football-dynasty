import { describe, expect, it } from 'vitest';
import { REAL_COUNTRIES, realWorld, SEASON_PROBLEMS } from './index';
import { LOANS, SALES } from './season2026';
import { newGame } from '../../engine/game';
import { returnLoans } from '../../engine/loans';
import { pName } from '../../engine/namesakes';
import { createLive } from '../../engine/live';

describe('real world 2026/27', () => {
  const w = realWorld();
  const players = w.players ?? [];
  it('applies every change it lists (names and clubs all known)', () => {
    expect(SEASON_PROBLEMS).toEqual([]);
  });
  it('starts in 2026/27', () => {
    expect(w.startYear).toBe(2026);
  });
  it('has every league at its real 2026/27 size (Belgium 18 and 15, Argentina 30; the rest unchanged)', () => {
    const real: Record<string, number> = { bel1: 18, bel2: 15, arg1: 30, arg2: 20 };
    for (const k of REAL_COUNTRIES) for (const l of k.leagues) {
      expect([l.id, w.clubs.filter((c) => c.league === l.id).length]).toEqual([l.id, real[l.id] ?? l.clubs.length]);
    }
    expect(w.leagues.find((l) => l.id === 'arg1')?.single).toBe(true);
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

  it('starts a career with real loans that end in the summer, or turn permanent with an obligation to buy', () => {
    const s = newGame({ seed: 3, userClubId: 'eng-arsenal', managerName: 'T', currency: 'GBP', world: w, source: 'real' });
    expect(s.year).toBe(2026);
    const ps = Object.values(s.players);
    const nwaneri = ps.find((p) => p.name === 'Ethan Nwaneri')!;
    expect([nwaneri.clubId, nwaneri.loan?.from]).toEqual(['ger-dortmund', 'eng-arsenal']);
    const kean = ps.find((p) => p.name === 'Moise Kean')!;
    expect([kean.clubId, kean.loan?.from, kean.loan?.obligation]).toEqual(['ita-como', 'ita-fiorentina', true]);
    const bound = ps.filter((p) => p.loan?.obligation);
    expect(bound.length).toBe(LOANS.filter((l) => l[3]).length);
    const buyers = new Map(bound.map((p) => [p, p.clubId])), deals = s.records?.deals?.length ?? 0;
    returnLoans(s);
    expect([nwaneri.clubId, nwaneri.loan]).toEqual(['eng-arsenal', undefined]);
    for (const [p, club] of buyers) expect([p.name, p.clubId, p.loan]).toEqual([p.name, club, undefined]);
    expect(s.records?.deals?.length ?? 0).toBe(deals + bound.length);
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
});

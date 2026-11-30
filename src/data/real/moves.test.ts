import { describe, expect, it } from 'vitest';
import { REAL_COUNTRIES, realWorld, SEASON_PROBLEMS } from './index';
import { LOANS, SALES } from './season2026';
import { newGame } from '../../engine/game';
import { returnLoans } from '../../engine/loans';

describe('real world 2026/27', () => {
  const w = realWorld();
  const players = w.players ?? [];
  it('applies every change it lists (names and clubs all known)', () => {
    expect(SEASON_PROBLEMS).toEqual([]);
  });
  it('starts in 2026/27', () => {
    expect(w.startYear).toBe(2026);
  });
  it('keeps every league the size its fixtures are made for', () => {
    for (const k of REAL_COUNTRIES) for (const l of k.leagues) {
      expect([l.id, w.clubs.filter((c) => c.league === l.id).length]).toEqual([l.id, l.clubs.length]);
    }
  });
  it('has no player twice and no player at a missing club', () => {
    const names = players.map((p) => p.name);
    expect(names.length).toBe(new Set(names).size);
    const ids = new Set(w.clubs.map((c) => c.id));
    expect(players.filter((p) => !ids.has(p.club))).toEqual([]);
  });
  it('puts loanees at the loan club, marked with their parent club', () => {
    for (const [name, from, to] of LOANS) {
      const p = players.find((x) => x.name === name);
      if (to === null) { expect(p).toBeUndefined(); continue; }
      expect(p && [p.club, p.loanFrom]).toEqual([to, from]);
    }
  });
  it('puts sold players at their new clubs', () => {
    for (const [name, to] of SALES) {
      const p = players.find((x) => x.name === name);
      if (to === null) expect(p).toBeUndefined(); else if (!LOANS.some(([n]) => n === name)) expect(p?.club).toBe(to);
    }
  });

  it('starts a career with real loans that end in the summer, or turn permanent with an obligation to buy', () => {
    const s = newGame({ seed: 3, userClubId: 'eng-arsenal', managerName: 'T', currency: 'GBP', world: w, source: 'real' });
    expect(s.year).toBe(2026);
    const ps = Object.values(s.players);
    const nwaneri = ps.find((p) => p.name === 'Ethan Nwaneri')!;
    expect([nwaneri.clubId, nwaneri.loan?.from]).toEqual(['ger-dortmund', 'eng-arsenal']);
    const other = ps.find((p) => p.loan && p !== nwaneri)!;
    other.loan!.obligation = true;
    const buyer = other.clubId, deals = s.records?.deals?.length ?? 0;
    returnLoans(s);
    expect([nwaneri.clubId, nwaneri.loan]).toEqual(['eng-arsenal', undefined]);
    expect([other.clubId, other.loan]).toEqual([buyer, undefined]);
    expect(s.records?.deals?.length ?? 0).toBe(deals + 1);
  });
});

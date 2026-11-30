import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { newGame, playMatchday, seasonOver, startNewSeason } from './game';
import { forEachPlayer, squadOf, withSquadIndex } from './index';
import type { GameState } from './types';

/** The index kept between days must always agree with a plain scan of every player. */
function check(s: GameState) {
  withSquadIndex(s, () => {
    for (const c of Object.keys(s.clubs)) {
      const scan = Object.values(s.players).filter((p) => p.clubId === c).map((p) => p.id).sort();
      expect(squadOf(s, c).map((p) => p.id).sort()).toEqual(scan);
    }
    const seen: string[] = [];
    forEachPlayer(s, (p) => seen.push(p.id));
    expect(seen.length).toBe(Object.keys(s.players).length);
    expect(new Set(seen).size).toBe(seen.length);
  });
}

describe('the squad index kept between days', () => {
  it('matches a scan of every player through a season, the summer and into the next', () => {
    const w = builtinWorld();
    const s = newGame({ seed: 5, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
    let n = 0;
    while (!seasonOver(s)) { playMatchday(s); if (++n % 10 === 0) check(s); }
    check(s);
    startNewSeason(s);
    check(s);
    for (let i = 0; i < 8; i++) playMatchday(s);
    check(s);
  }, 120_000);
});

import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { inHouseEdge } from './friendlies';
import { advanceDay, daysToNextMatch, newGame, nextUserFixture, today } from './game';
import { cantPlayInHouse, playInHouse } from './inhouse';

const game = () => {
  const w = builtinWorld();
  const s = newGame({ seed: 31, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
  // A useful practice match must fall 2–7 days before our next fixture.
  // Careers now start at the transfer window, several weeks before the season.
  for (let i = 0; i < 150 && !((daysToNextMatch(s) ?? 0) >= 2 && (daysToNextMatch(s) ?? 99) <= 7 && !cantPlayInHouse(s)); i++) advanceDay(s);
  return s;
};

describe('in-house games', () => {
  it('first team v reserves: a report, no stats, and the starters sharper for the next match', () => {
    const s = game();
    expect(cantPlayInHouse(s)).toBeUndefined();
    const apps = Object.values(s.players).filter((p) => p.clubId === s.userClubId).reduce((a, p) => a + p.current.apps, 0);
    expect(playInHouse(s)).toBeNull();
    expect(s.inbox[0].subject).toMatch(/^In-house game: first team \d+–\d+ reserves$/);
    expect(Object.values(s.players).filter((p) => p.clubId === s.userClubId).reduce((a, p) => a + p.current.apps, 0)).toBe(apps);
    const f = nextUserFixture(s);
    const next = f ? s.calendar[f.matchday - 1]?.date : undefined;
    expect(inHouseEdge(s, next)).toBeGreaterThan(1);
    expect(inHouseEdge(s, '2099-01-01')).toBe(1);
  });

  it('one a week at most, and never the day before a match', () => {
    const s = game();
    playInHouse(s);
    expect(playInHouse(s)).toBe('One a week at most.');
    for (let i = 0; i < 20 && (daysToNextMatch(s) ?? 9) > 1; i++) advanceDay(s);
    delete s.inHouse;
    expect(cantPlayInHouse(s)).toBe('Not on a match day or the day before one.');
  });
});

import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { inHouseEdge } from './friendlies';
import { advanceDay, daysToNextMatch, newGame, today } from './game';
import { cantPlayInHouse, playInHouse } from './inhouse';

const game = () => {
  const w = builtinWorld();
  const s = newGame({ seed: 31, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
  // move on to a quiet midweek day: two or more days before the next match
  for (let i = 0; i < 40 && !((daysToNextMatch(s) ?? 0) >= 2 && !cantPlayInHouse(s)); i++) advanceDay(s);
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
    const next = s.calendar.find((c) => c.date > today(s))?.date;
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

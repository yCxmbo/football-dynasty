import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import type { GameState } from './types';
import { settleIndependentDevelopment } from './independent-player-development';

describe('independent annual player development', () => {
  it('ages players once per absolute calendar year even after moving countries', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const p = Object.values(s.players).find(p => p.clubId === s.userClubId)!;
    const foreign = Object.values(s.clubs).find(c => c.league && c.country !== 'eng')!;
    const year = s.year;
    s.today = '2027-06-01';
    s.independentDomesticSeasons = Object.fromEntries(s.world.leagues.map(l => [l.id, { year, finalizedYear: year }]));
    const age = p.age;
    const foreignPlayer = Object.values(s.players).find(p => p.clubId === foreign.id)!;
    const foreignAge = foreignPlayer.age;
    expect(settleIndependentDevelopment(s, 'eng', year)).toBe(true);
    expect(p.age).toBe(age + 1);
    expect(p.independentDevelopmentYear).toBe(2027);
    expect(foreignPlayer.age).toBe(foreignAge);
    expect(settleIndependentDevelopment(s, 'eng', year)).toBe(true);
    expect(p.age).toBe(age + 1);
    p.clubId = foreign.id;
    s.today = '2027-12-01';
    expect(settleIndependentDevelopment(s, foreign.country, year)).toBe(true);
    expect(p.age).toBe(age + 1);
    const loaded = JSON.parse(JSON.stringify(s)) as GameState;
    loaded.today = '2028-12-01';
    for (const l of loaded.world.leagues.filter(l => l.country === foreign.country)) {
      loaded.independentDomesticSeasons![l.id] = { year: year + 1, finalizedYear: year + 1 };
    }
    expect(settleIndependentDevelopment(loaded, foreign.country, year + 1)).toBe(true);
    expect(loaded.players[p.id].age).toBe(age + 2);
  });
  it('does not change unfinished or non-enabled careers', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const before = JSON.stringify(s);
    expect(settleIndependentDevelopment(s, 'eng', s.year)).toBe(false);
    expect(JSON.stringify(s)).toBe(before);
  });
});

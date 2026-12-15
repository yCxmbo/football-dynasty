import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { renewIndependentSquads } from './independent-squad-renewal';

describe('independent squad renewal', () => {
  it('renews the closing pyramid without removing foreign players', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const year = s.year + 1;
    s.today = '2027-06-01';
    const country = s.clubs[s.userClubId].country;
    const leagues = s.world.leagues.filter(l => l.country === country);
    s.independentDomesticSeasons = Object.fromEntries(leagues.map(l => [l.id, { year }]));
    const old = Object.values(s.players).find(p => p.clubId === s.userClubId && p.squad === 'First team' && !p.loan && !p.preContract)!;
    old.age = 37;
    old.independentDevelopmentYear = 2027;
    const foreign = Object.values(s.players).find(p => s.clubs[p.clubId]?.league && s.clubs[p.clubId]?.country !== country)!;
    const snapshot = JSON.stringify(foreign);
    const before = new Set(Object.keys(s.players));
    expect(renewIndependentSquads(s, country, year)).toBe(true);
    expect(s.players[old.id]).toBeUndefined();
    expect(JSON.stringify(s.players[foreign.id])).toBe(snapshot);
    const added = Object.values(s.players).filter(p => !before.has(p.id));
    expect(added.some(p => p.squad === 'U18')).toBe(true);
    expect(added.every(p => s.clubs[p.clubId].country === country)).toBe(true);
    expect(s.lineup.every(id => !!s.players[id])).toBe(true);
  });
  it('rejects a mismatched domestic year without mutation', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const before = JSON.stringify(s);
    expect(renewIndependentSquads(s, 'eng', s.year + 1)).toBe(false);
    expect(JSON.stringify(s)).toBe(before);
  });
});

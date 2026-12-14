import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { expireContracts } from './transfers';
import { FREE_AGENT } from './types';

describe('independent contract expiration', () => {
  it('expires only eligible contracts in a completed domestic season', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const us = s.clubs[s.userClubId];
    const league = us.league!;
    const players = Object.values(s.players).filter(p => p.clubId === us.id && p.squad === 'First team' && !p.loan && !p.preContract && p.contractType !== 'youth');
    const [expired, future] = players;
    const other = Object.values(s.players).find(p => s.clubs[p.clubId]?.country && s.clubs[p.clubId].country !== us.country)!;
    expired.contractEnd = 2028;
    future.contractEnd = 2029;
    other.contractEnd = 2028;
    s.independentDomesticSeasons = { [league]: { year: 2028 } };
    expireContracts(s, us.country);
    expect(expired.clubId).toBe(us.id);
    s.independentDomesticSeasons[league].finalizedYear = 2028;
    const otherClub = other.clubId;
    expireContracts(s, us.country);
    expect(expired.clubId).toBe(FREE_AGENT);
    expect(future.clubId).toBe(us.id);
    expect(other.clubId).toBe(otherClub);
    expect(other.contractEnd).toBe(2028);
    const before = JSON.stringify(s);
    expireContracts(s, us.country);
    expect(JSON.stringify(s)).toBe(before);
  });
  it('does not release independent players during shared rollover', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const us = s.clubs[s.userClubId];
    const p = Object.values(s.players).find(p => p.clubId === us.id && p.squad === 'First team')!;
    p.contractEnd = s.year;
    s.independentDomesticSeasons = { [us.league!]: { year: s.year } };
    expireContracts(s);
    expect(p.clubId).toBe(us.id);
    expect(p.contractEnd).toBe(s.year);
  });
});

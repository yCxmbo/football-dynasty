import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { honourPreContract } from './contracts';
import { expireContracts } from './transfers';

describe('independent precontracts', () => {
  it('waits for source completion and uses destination season for the new contract', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const source = s.clubs[s.userClubId];
    const destination = Object.values(s.clubs).find(c => c.league && c.country !== source.country)!;
    const p = Object.values(s.players).find(p => p.clubId === source.id && p.squad === 'First team' && !p.loan && p.contractType !== 'youth')!;
    p.contractEnd = 2028;
    p.preContract = destination.id;
    s.independentDomesticSeasons = {
      [source.league!]: { year: 2028 },
      [destination.league!]: { year: 2029 },
    };
    expect(honourPreContract(s, p)).toBe(false);
    expireContracts(s, source.country);
    expect(p.clubId).toBe(source.id);
    s.independentDomesticSeasons[source.league!].finalizedYear = 2028;
    expireContracts(s, source.country);
    expect(p.clubId).toBe(destination.id);
    expect(p.contractEnd).toBe(2031);
    expect(p.joined).toBe(2029);
    expect(p.preContract).toBeUndefined();
    const wage = p.wage;
    expireContracts(s, source.country);
    expect(p.wage).toBe(wage);
  });
});

import { describe, expect, it } from 'vitest';
import { internationalRecruitmentBonus, recruitmentMarkets } from './ai-international-recruitment';
import { canRegisterRecruit } from './registration';
import { clubLoyalty } from './transfer-preferences';
import { createRng } from './rng';
import { completeDeal, runMarket } from './market';
import { newGame } from './game';
import { squadOf } from './index';
import type { Player } from './types';

const candidate = (extra: Partial<Player> = {}) => ({
  id: 'candidate', nationality: 'BRA', potential: 130, ability: 110, age: 24, ...extra,
} as Player);

describe('international AI recruitment', () => {
  it('rewards established scouting markets without excluding unfamiliar countries', () => {
    const buyer = { country: 'eng', reputation: 60 };
    const p = candidate();
    expect(internationalRecruitmentBonus(buyer, 'eng', p, new Set())).toBe(2);
    expect(internationalRecruitmentBonus(buyer, 'bra', p, new Set())).toBe(-2);
    expect(internationalRecruitmentBonus({ ...buyer, reputation: 85 }, 'bra', p, new Set())).toBe(-0.5);
    expect(internationalRecruitmentBonus(buyer, 'bra', p, recruitmentMarkets([p]))).toBe(1);
    expect(internationalRecruitmentBonus(buyer, 'fra', p, new Set())).toBe(0);
    expect(internationalRecruitmentBonus(buyer, 'custom', p, new Set())).toBe(0);
    expect(internationalRecruitmentBonus(buyer, 'bra', candidate({ nationality: 'ENG' }), new Set())).toBe(2);
  });

  it('forecasts the actual competitive registration list without modifying a club roster', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const buyer = s.clubs.bla;
    s.world = { ...s.world, leagues: s.world.leagues.map(l => l.id === buyer.league
      ? { ...l, registration: { name: 'Test quota', nonEUMax: 1 } } : l) };
    const senior = squadOf(s, buyer.id).filter(p => p.squad === 'First team');
    for (const q of senior) { q.nationality = 'ENG'; q.ability = 100; }
    senior[0].nationality = 'ARG'; senior[0].ability = 150;
    const p = candidate();
    const before = JSON.stringify(s);
    expect(canRegisterRecruit(s, buyer.id, p, 5000)).toBe(false);
    expect(canRegisterRecruit(s, buyer.id, candidate({ ability: 160 }), 5000)).toBe(true);
    expect(canRegisterRecruit(s, buyer.id, candidate({ nationality: 'ENG' }), 5000)).toBe(true);
    expect(JSON.stringify(s)).toBe(before);
  });

  it('uses the proposed wage for designated-player slots rather than the old salary', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const buyer = s.clubs.bla;
    s.world = { ...s.world, leagues: s.world.leagues.map(l => l.id === buyer.league
      ? { ...l, registration: { name: 'Test DP quota', dpMax: 1, dpWage: 12500 } } : l) };
    const senior = squadOf(s, buyer.id).filter(p => p.squad === 'First team');
    for (const q of senior) { q.wage = 1000; q.ability = 100; }
    senior[0].wage = 13000; senior[0].ability = 150;
    const p = candidate({ wage: 1000 });
    expect(canRegisterRecruit(s, buyer.id, p, 13000)).toBe(false);
    expect(canRegisterRecruit(s, buyer.id, p, 1000)).toBe(true);
  });

  it('uses independent domestic years for tenure and between-season signings', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const seller = s.clubs.ash, buyer = Object.values(s.clubs).find(c => c.league && c.country !== seller.country)!;
    const p = squadOf(s, seller.id).find(p => p.squad === 'First team')!;
    s.experimentalIndependentRollover = true;
    s.independentDomesticSeasons = { [seller.league!]: { year: 2029 }, [buyer.league!]: { year: 2028, finalizedYear: 2028 } };
    p.joined = 2027; p.morale = 'ok'; p.captain = false;
    expect(clubLoyalty(s, p)).toBeCloseTo(0.12);
    s.experimentalIndependentRollover = false;
    expect(clubLoyalty(s, p)).toBe(0);
    s.experimentalIndependentRollover = true;
    completeDeal(s, p, buyer.id, 1_000_000, '2028/29');
    expect(p.clubId).toBe(buyer.id);
    expect(p.joined).toBe(2029);
    expect(p.contractEnd).toBe(2033);
  });

  it('does not settle ordinary transfers outside the destination registration window', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const buyer = s.clubs.bla;
    s.experimentalIndependentRollover = true;
    s.independentDomesticSeasons = { [buyer.league!]: { year: 2028 } };
    s.today = '2028-10-15';
    buyer.balance = 500_000_000; buyer.transferBudget = 100_000_000; buyer.wageBudget = 10_000_000;
    const before = buyer.balance;
    expect(runMarket(s, createRng(1), 'Summer', '2028/29', buyer.country, { buyer: id => id === buyer.id })).toEqual([]);
    expect(buyer.balance).toBe(before);
  });
});

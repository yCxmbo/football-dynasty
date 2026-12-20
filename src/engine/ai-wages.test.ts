import { describe, expect, it } from 'vitest';
import { newGame, firstTeam, refillSquad } from './game';
import { wageBillOf } from './index';
import { aiCanCommitWage, aiRenewalYears, strategicRenewalYears, emergencyCoverageWage, RECOVERY_SQUAD_TEMPLATE } from './ai-wages';
import type { Player } from './types';
import { renewAIExpiringContracts } from './market';
import { createRng } from './rng';
import { reviewFinancialDistress } from './distress';

describe('AI wage management', () => {
  it('rebuilds missing recovery positions on cheap one-year contracts', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = Object.values(s.clubs).find(c => c.id !== s.userClubId && !!c.league)!;
    for (const p of Object.values(s.players)) if (p.clubId === c.id) delete s.players[p.id];
    c.balance = -10_000_000;
    reviewFinancialDistress(c, 13, 1_000_000);
    refillSquad(s, createRng(42), c, new Map());
    const squad = firstTeam(s,c.id);
    expect(squad.length).toBe(18);
    for (const pos of RECOVERY_SQUAD_TEMPLATE) expect(squad.filter(p => p.pos === pos).length).toBe(RECOVERY_SQUAD_TEMPLATE.filter(p => p === pos).length);
    expect(squad.every(p => p.wage <= emergencyCoverageWage(c.reputation) && p.contractEnd === s.year + 1)).toBe(true);
    expect(c.balance).toBe(-10_000_000);
    expect(c.transferBudget).toBe(0);
  });
  it('assesses net replacement wages and blocks unaffordable or distressed commitments', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = Object.values(s.clubs).find(c => c.id !== s.userClubId && !!c.league)!;
    c.balance = 100_000_000;
    c.wageBudget = wageBillOf(s, c.id) + 10_000;
    expect(aiCanCommitWage(s, c.id, 10_000)).toBe(true);
    expect(aiCanCommitWage(s, c.id, 10_001)).toBe(false);
    expect(aiCanCommitWage(s, c.id, 20_000, 10_000)).toBe(true);
    expect(aiCanCommitWage(s, c.id, NaN)).toBe(false);
    c.balance = -10_000_000;
    expect(aiCanCommitWage(s, c.id, 1)).toBe(false);
    reviewFinancialDistress(c, 13, 1_000_000);
    c.balance = 100_000_000;
    expect(aiCanCommitWage(s, c.id, 1)).toBe(false);
  });
  it('keeps essential expiring contracts on short terms without unilateral wage cuts', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = Object.values(s.clubs).find(c => c.id !== s.userClubId && !!c.league)!;
    const p = firstTeam(s, c.id)[0];
    p.age = 25;
    c.balance = 100_000_000; c.wageBudget = wageBillOf(s,c.id) + 10_000;
    expect(aiRenewalYears(s,p,1)).toBe(3);
    const wage = p.wage;
    c.balance = -10_000_000;
    expect(aiRenewalYears(s,p,1)).toBe(1);
    expect(aiRenewalYears(s,p,17)).toBe(0);
    expect(p.wage).toBe(wage);
    expect(aiRenewalYears(s,firstTeam(s,'ash')[0],1)).toBe(0);
  });
});

describe('independent strategic retention', () => {
  const player = (id: string, pos: Player['pos'] = 'CM', extra: Partial<Player> = {}) =>
    ({ id, pos, age: 24, ability: 100, potential: 110, ...extra } as Player);
  const filler = Array.from({ length: 22 }, (_, i) => player('f' + i));

  it('retains a necessary backup goalkeeper even below the old rank cutoff', () => {
    const keeper = player('g', 'GK', { age: 33 });
    expect(strategicRenewalYears(keeper, [...filler, keeper, player('g2', 'GK')], 23, false)).toBe(1);
    expect(strategicRenewalYears(keeper, [...filler, keeper, player('g2', 'GK'), player('g3', 'GK')], 23, false)).toBe(0);
  });

  it('protects high-upside prospects but avoids lengthy contracts under financial pressure', () => {
    const young = player('y', 'CM', { age: 20, potential: 140 });
    expect(strategicRenewalYears(young, [...filler, young], 19, false)).toBe(4);
    expect(strategicRenewalYears(young, [...filler, young], 19, true)).toBe(0);
    expect(strategicRenewalYears(young, [...filler, young], 9, true)).toBe(1);
    expect(strategicRenewalYears(player('v', 'CM', { age: 31 }), filler, 8, false)).toBe(2);
  });

  it('renews eligible AI contracts once using their own domestic year, without changing wages or cash', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = Object.values(s.clubs).find(c => c.id !== s.userClubId && !!c.league)!;
    const squad = firstTeam(s, c.id);
    const [core, listed, leaving, loaned] = squad;
    s.experimentalIndependentRollover = true;
    s.independentDomesticSeasons = { [c.league!]: { year: 2028 } };
    c.balance = 100_000_000;
    c.reputation = 80;
    c.wageBudget = wageBillOf(s, c.id) + 10_000;
    for (const p of squad) p.contractEnd = 2029;
    for (const p of [core, listed, leaving, loaned]) {
      p.contractEnd = 2028; p.age = 20; p.ability = 100; p.potential = 150; p.morale = 'high';
      delete p.loan; delete p.preContract; delete p.retirementPlan;
    }
    // Make the prospect an unambiguous top-ranked player.
    for (const p of squad) if (p !== core && p.ability > 100) p.ability = 100;
    s.transferListedAI = [listed.id];
    leaving.preContract = s.userClubId;
    loaned.loan = { from: s.userClubId } as NonNullable<Player['loan']>;
    const before = core.wage;
    expect(renewAIExpiringContracts(s, c.id).map(p => p.id)).toEqual([core.id]);
    expect(core.contractEnd).toBe(2032);
    expect(core.wage).toBe(before);
    expect(c.balance).toBe(100_000_000);
    expect(listed.contractEnd).toBe(2028);
    expect(leaving.contractEnd).toBe(2028);
    expect(loaned.contractEnd).toBe(2028);
    expect(renewAIExpiringContracts(s, c.id)).toEqual([]);
    expect(renewAIExpiringContracts(s, s.userClubId)).toEqual([]);
    core.contractEnd = 2028;
    s.experimentalIndependentRollover = false;
    expect(renewAIExpiringContracts(s, c.id)).toEqual([]);
    expect(core.contractEnd).toBe(2028);
  });
});

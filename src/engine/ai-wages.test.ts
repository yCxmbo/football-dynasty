import { describe, expect, it } from 'vitest';
import { newGame, firstTeam, refillSquad } from './game';
import { wageBillOf } from './index';
import { aiCanCommitWage, aiRenewalYears, emergencyCoverageWage, RECOVERY_SQUAD_TEMPLATE } from './ai-wages';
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

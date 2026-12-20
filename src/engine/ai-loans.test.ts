import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { squadOf, wageBillOf } from './index';
import { canSpareForLoan, loanOpportunity, runAILoans } from './ai-loans';
import { returnLoans } from './loans';
import type { Player } from './types';

const player = (id: string, pos: Player['pos'] = 'CM', extra: Partial<Player> = {}) =>
  ({ id, pos, squad: 'First team', age: 21, ability: 110, potential: 140, ...extra } as Player);

describe('independent AI development loans', () => {
  it('requires an actual starting opportunity, not just an open roster slot', () => {
    const p = player('target', 'GK');
    const squad = Array.from({ length: 20 }, (_, i) => player('f' + i, 'CM'));
    expect(loanOpportunity(p, [...squad, player('weak', 'GK', { ability: 100 })], ['GK', 'CM'])).toBeDefined();
    expect(loanOpportunity(p, [...squad, player('strong', 'GK', { ability: 115 })], ['GK', 'CM'])).toBeUndefined();
    expect(loanOpportunity(p, squad, ['CM'])).toBeUndefined();
  });

  it('protects parent club starters and two permanent keepers', () => {
    const p = player('target', 'GK');
    const squad = Array.from({ length: 20 }, (_, i) => player('f' + i));
    const strong = player('starter', 'GK', { ability: 130 });
    expect(canSpareForLoan(p, [...squad, p, strong], ['GK'])).toBe(false);
    expect(canSpareForLoan(p, [...squad, p, strong, player('backup', 'GK')], ['GK'])).toBe(true);
    expect(canSpareForLoan({ ...p, ability: 150 }, [...squad, p, strong, player('backup', 'GK')], ['GK'])).toBe(false);
  });

  function setup() {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const us = s.clubs.ash;
    const [parent, borrower] = Object.values(s.clubs).filter(c => c.id !== us.id && c.country === us.country && c.league);
    s.experimentalIndependentRollover = true;
    s.independentDomesticSeasons = { [parent.league!]: { year: 2028 }, [borrower.league!]: { year: 2028 } };
    s.today = '2028-08-20';
    s.world = { ...s.world, rivalries: [] };
    for (const p of Object.values(s.players)) p.age = 27;
    const parentTeam = squadOf(s, parent.id).filter(p => p.squad === 'First team');
    const p = parentTeam.find(p => p.pos === 'GK')!;
    p.squad = 'U21'; p.age = 20; p.ability = 110; p.potential = 140;
    p.contractEnd = 2029; p.injuredFor = 0; p.wage = 1000;
    delete p.loan; delete p.preContract; delete p.retirementPlan;
    for (const q of parentTeam.filter(q => q !== p && q.pos === 'GK')) q.ability = 125;
    const team = squadOf(s, borrower.id).filter(q => q.squad === 'First team');
    for (const q of team) q.ability = q.pos === 'GK' ? 80 : 100;
    for (const q of team.slice(24)) q.squad = 'U21';
    parent.reputation = 80; borrower.reputation = 60;
    borrower.balance = 100_000_000;
    borrower.wageBudget = wageBillOf(s, borrower.id) + 2000;
    return { s, p, parent, borrower };
  }

  it('moves wages and returns the player through existing domestic rollover without transfer fees', () => {
    const { s, p, parent, borrower } = setup();
    const parentBill = wageBillOf(s, parent.id), borrowerBill = wageBillOf(s, borrower.id);
    const cash = borrower.balance, budget = borrower.transferBudget;
    expect(runAILoans(s, [borrower.id]).map(q => q.id)).toEqual([p.id]);
    expect(p.clubId).toBe(borrower.id);
    expect(p.loan).toMatchObject({ from: parent.id, until: 2028, squad: 'U21' });
    expect(p.contractEnd).toBe(2029);
    expect(wageBillOf(s, parent.id)).toBe(parentBill - p.wage);
    expect(wageBillOf(s, borrower.id)).toBe(borrowerBill + p.wage);
    expect(borrower.balance).toBe(cash);
    expect(borrower.transferBudget).toBe(budget);
    expect(runAILoans(s, [borrower.id])).toEqual([]);
    s.independentDomesticSeasons![borrower.league!].finalizedYear = 2028;
    returnLoans(s, undefined, borrower.country);
    expect(p.clubId).toBe(parent.id);
    expect(p.squad).toBe('U21');
    expect(p.loan).toBeUndefined();
    expect(p.contractEnd).toBe(2029);
  });

  it('rejects closed windows, unaffordable wages, pre-contracts and legacy careers', () => {
    const { s, p, borrower } = setup();
    s.today = '2028-10-15';
    expect(runAILoans(s, [borrower.id])).toEqual([]);
    s.today = '2028-08-20';
    borrower.wageBudget = wageBillOf(s, borrower.id);
    expect(runAILoans(s, [borrower.id])).toEqual([]);
    borrower.wageBudget += 2000;
    p.preContract = borrower.id;
    expect(runAILoans(s, [borrower.id])).toEqual([]);
    delete p.preContract;
    s.experimentalIndependentRollover = false;
    expect(runAILoans(s, [borrower.id])).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { squadOf, wageBillOf } from './index';
import { canSpareForLoan, hasLoanContractRunway, loanOpportunity, recallAIUnderusedLoans, runAILoans } from './ai-loans';
import { expireContracts } from './transfers';
import { openWindow } from './windows';
import { returnLoans } from './loans';
import { buySuccessfulAILoans } from './market';
import { aiLoanPerformance, monitoredAILoan, recordAILoanMatch, successfulAILoan } from './ai-loan-monitor';
import type { Fixture, Player } from './types';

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

  it('collects observed competitive minutes once and excludes unavailable games', () => {
    const { s, p, borrower } = setup();
    expect(runAILoans(s, [borrower.id])).toEqual([p]);
    const fixture = (id: string, minutes = 0, comp = 'league') => ({
      id, homeId: borrower.id, awayId: s.userClubId, date: '2028-09-01', comp,
      result: { ratings: { home: minutes ? [{ playerId: p.id, minutes, rating: 7 }] : [], away: [] } }
    } as unknown as Fixture);
    p.injuredFor = 1;
    recordAILoanMatch(s, fixture('injured'));
    p.injuredFor = 0; p.suspendedFor = 1;
    recordAILoanMatch(s, fixture('suspended'));
    p.suspendedFor = 0;
    recordAILoanMatch(s, fixture('friendly', 90, 'friendly'));
    recordAILoanMatch(s, fixture('played', 30));
    recordAILoanMatch(s, fixture('played', 30));
    recordAILoanMatch(s, fixture('bench'));
    const report = aiLoanPerformance(p, '2028-11-01');
    expect(report).toMatchObject({ games: 2, apps: 1, minutes: 30, rating: 7, underused: false });
  });

  it('recalls a persistently underused prospect only in a safe window and prevents same-window reloan', () => {
    const { s, p, parent, borrower } = setup();
    expect(runAILoans(s, [borrower.id])).toEqual([p]);
    p.suspendedFor = 0; p.injuredFor = 0;
    delete p.injuryReturnOn;
    for (let i = 0; i < 8; i++) {
      recordAILoanMatch(s, {
        id: 'bench' + i, homeId: borrower.id, awayId: s.userClubId, date: '2028-09-' + (10 + i),
        comp: 'league', result: { ratings: { home: [], away: [] } }
      } as unknown as Fixture);
    }
    expect(aiLoanPerformance(p, '2028-10-01').underused).toBe(false);
    expect(aiLoanPerformance(p, '2029-01-20').underused).toBe(true);
    parent.balance = 100_000_000;
    parent.wageBudget = wageBillOf(s, parent.id) + p.wage + 1000;
    s.today = '2028-11-01';
    expect(recallAIUnderusedLoans(s, [parent.id])).toEqual([]);
    s.today = '2029-01-20';
    const cover = squadOf(s, borrower.id).filter(q => q.id !== p.id && q.squad === 'First team' && q.pos === p.pos);
    for (const q of cover.slice(1)) q.squad = 'U21';
    expect(recallAIUnderusedLoans(s, [parent.id])).toEqual([]);
    for (const q of cover.slice(1)) q.squad = 'First team';
    expect(cover.length).toBeGreaterThanOrEqual(2);
    const before = wageBillOf(s, parent.id);
    expect(recallAIUnderusedLoans(s, [parent.id])).toEqual([p]);
    expect(p.clubId).toBe(parent.id);
    expect(p.squad).toBe('U21');
    expect(p.contractEnd).toBe(2029);
    expect(p.loan).toBeUndefined();
    expect(p.aiLoanRecalledOn).toBe(s.today);
    expect(wageBillOf(s, parent.id)).toBe(before + p.wage);
    expect(recallAIUnderusedLoans(s, [parent.id])).toEqual([]);
    expect(runAILoans(s, [borrower.id])).toEqual([]);
  });

  function goodSpell(p: Player, dates: string[], minutes = 80, rating = 7.1) {
    p.loan!.monitor = { matches: dates.map((date, i) => ({ fixtureId: 'successful-' + i, date, minutes, rating })) };
  }
  const datesIn = (month: string) => Array.from({ length: 8 }, (_, i) => month + '-' + (10 + i));

  it('requires sustained recent competitive performance for a continuation', () => {
    const { s, p, borrower } = setup();
    expect(runAILoans(s, [borrower.id])).toEqual([p]);
    goodSpell(p, datesIn('2028-12'));
    expect(successfulAILoan(p, '2029-01-20', true)).toBe(true);
    expect(successfulAILoan(p, '2029-04-20')).toBe(false);
    goodSpell(p, datesIn('2028-12'), 40, 7.1);
    expect(successfulAILoan(p, '2029-01-20')).toBe(false);
    goodSpell(p, datesIn('2028-12'), 80, 6.7);
    expect(successfulAILoan(p, '2029-01-20')).toBe(true);
    expect(successfulAILoan(p, '2029-01-20', true)).toBe(false);
  });

  it('extends a successful affordable loan for one further campaign without fees or changing its parent contract', () => {
    const { s, p, parent, borrower } = setup();
    p.contractEnd = 2030;
    expect(runAILoans(s, [borrower.id])).toEqual([p]);
    goodSpell(p, datesIn('2029-05'));
    s.today = '2029-06-01';
    s.independentDomesticSeasons![parent.league!].finalizedYear = 2028;
    s.independentDomesticSeasons![borrower.league!].finalizedYear = 2028;
    const before = borrower.balance;
    returnLoans(s, undefined, borrower.country);
    expect(p.clubId).toBe(borrower.id);
    expect(p.loan).toMatchObject({ from: parent.id, until: 2029, extensions: 1, monitor: { matches: [] } });
    expect(p.contractEnd).toBe(2030);
    expect(borrower.balance).toBe(before);
    returnLoans(s, undefined, borrower.country);
    expect(p.loan?.until).toBe(2029);
    // The extended loan returns at its next expiry, not an indefinite renewal.
    s.independentDomesticSeasons![parent.league!] = { year: 2029, finalizedYear: 2029 };
    s.independentDomesticSeasons![borrower.league!] = { year: 2029, finalizedYear: 2029 };
    s.today = '2030-06-01';
    goodSpell(p, datesIn('2030-05'));
    p.contractEnd = 2032;
    returnLoans(s, undefined, borrower.country);
    expect(p.clubId).toBe(parent.id);
    expect(p.loan).toBeUndefined();
  });

  it('buys a successful loanee only within real financial and registration constraints', () => {
    const { s, p, parent, borrower } = setup();
    p.age = 22; p.potential = 125; p.value = 2_000_000;
    expect(runAILoans(s, [borrower.id])).toEqual([p]);
    goodSpell(p, datesIn('2028-12'));
    s.today = '2029-01-20';
    borrower.balance = 500_000_000;
    borrower.transferBudget = 0;
    borrower.wageBudget = wageBillOf(s, borrower.id) + 100_000;
    expect(buySuccessfulAILoans(s, [borrower.id], '2028/29')).toEqual([]);
    borrower.transferBudget = 100_000_000;
    s.today = '2029-03-01';
    expect(buySuccessfulAILoans(s, [borrower.id], '2028/29')).toEqual([]);
    s.today = '2029-01-20';
    delete p.releaseClause;
    const buyerCash = borrower.balance, parentCash = parent.balance, budget = borrower.transferBudget;
    expect(buySuccessfulAILoans(s, [borrower.id], '2028/29')).toEqual([p]);
    expect(p.clubId).toBe(borrower.id);
    expect(p.loan).toBeUndefined();
    expect(p.contractType).toBe('full-time');
    expect(borrower.balance).toBe(buyerCash - 2_000_000);
    expect(borrower.transferBudget).toBe(budget - 2_000_000);
    expect(parent.balance).toBe(parentCash + 2_000_000);
    expect(buySuccessfulAILoans(s, [borrower.id], '2028/29')).toEqual([]);
  });
});

describe('international AI loan calendars', () => {
  function foreignSetup() {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const us = s.clubs.ash;
    const borrower = Object.values(s.clubs).find(c => c.id !== us.id && c.league && c.country === us.country)!;
    const parent = Object.values(s.clubs).find(c => c.league && c.country !== us.country)!;
    s.experimentalIndependentRollover = true;
    s.independentDomesticSeasons = { [parent.league!]: { year: 2029 }, [borrower.league!]: { year: 2028 } };
    s.today = '2029-02-01';
    s.world = { ...s.world, rivalries: [] };
    expect(openWindow(s, borrower.country)).toBeDefined();
    expect(openWindow(s, parent.country)).toBeDefined();
    for (const q of Object.values(s.players)) q.age = 27;
    const parentTeam = squadOf(s, parent.id).filter(q => q.squad === 'First team');
    const p = parentTeam.find(q => q.pos === 'GK')!;
    p.squad = 'U21'; p.age = 20; p.ability = 110; p.potential = 140;
    p.contractEnd = 2031; p.injuredFor = 0; p.wage = 1000;
    delete p.loan; delete p.preContract; delete p.retirementPlan;
    for (const q of parentTeam.filter(q => q !== p && q.pos === 'GK')) q.ability = 125;
    const team = squadOf(s, borrower.id).filter(q => q.squad === 'First team');
    for (const q of team) q.ability = q.pos === 'GK' ? 80 : 100;
    for (const q of team.slice(24)) q.squad = 'U21';
    parent.reputation = 80; borrower.reputation = 60;
    borrower.balance = 100_000_000; borrower.wageBudget = wageBillOf(s, borrower.id) + 2000;
    return { s, parent, borrower, p };
  }

  it('requires longer parent contract runway for international loans', () => {
    expect(hasLoanContractRunway(2029, 2028, false)).toBe(true);
    expect(hasLoanContractRunway(2029, 2028, true)).toBe(false);
    expect(hasLoanContractRunway(2030, 2028, true)).toBe(true);
    const { s, p, parent, borrower } = foreignSetup();
    p.contractEnd = 2030;
    expect(runAILoans(s, [borrower.id])).toEqual([]);
    p.contractEnd = 2031;
    expect(runAILoans(s, [borrower.id])).toEqual([p]);
    expect(p.loan).toMatchObject({ from: parent.id, until: 2028, international: { parentYear: 2029 } });
    expect(monitoredAILoan(s, p)).toBe(true);
  });

  it('returns at the borrower rollover, not at an intervening parent season, preserving wages and contract', () => {
    const { s, p, parent, borrower } = foreignSetup();
    const parentBill = wageBillOf(s, parent.id), borrowerBill = wageBillOf(s, borrower.id);
    expect(runAILoans(s, [borrower.id])).toEqual([p]);
    expect(wageBillOf(s, parent.id)).toBe(parentBill - p.wage);
    expect(wageBillOf(s, borrower.id)).toBe(borrowerBill + p.wage);
    s.independentDomesticSeasons![parent.league!] = { year: 2029, finalizedYear: 2029 };
    returnLoans(s, undefined, parent.country);
    expect(p.clubId).toBe(borrower.id);
    s.independentDomesticSeasons![parent.league!] = { year: 2030 };
    returnLoans(s);
    expect(p.clubId).toBe(borrower.id);
    s.independentDomesticSeasons![borrower.league!] = { year: 2028, finalizedYear: 2028 };
    returnLoans(s, undefined, borrower.country);
    expect(p.clubId).toBe(parent.id);
    expect(p.loan).toBeUndefined();
    expect(p.contractEnd).toBe(2031);
    expect(wageBillOf(s, parent.id)).toBe(parentBill);
    expect(wageBillOf(s, borrower.id)).toBe(borrowerBill);
  });

  it('fails safe before parent contract expiration if an unusually delayed borrower has not completed its season', () => {
    const { s, p, parent, borrower } = foreignSetup();
    expect(runAILoans(s, [borrower.id])).toEqual([p]);
    s.independentDomesticSeasons![parent.league!] = { year: 2031, finalizedYear: 2031 };
    returnLoans(s, undefined, parent.country);
    expect(p.clubId).toBe(parent.id);
    expect(p.loan).toBeUndefined();
    expireContracts(s, parent.country);
    expect(p.clubId === 'free' || p.contractEnd > 2031).toBe(true);
    const after = JSON.stringify(p);
    returnLoans(s, undefined, parent.country);
    expect(JSON.stringify(p)).toBe(after);
  });
});

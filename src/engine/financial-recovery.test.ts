import { describe, expect, it } from 'vitest';
import { newGame, firstTeam } from './game';
import { recoverAIClub, recoverIndependentAIClub, recoveryCandidates } from './financial-recovery';
import { reviewFinancialDistress } from './distress';
import { assessAISale } from './ai-sale-policy';
import { openWindow } from './windows';
import { derbyName } from './rivalries';
import { withSquadIndex } from './index';
import { canRegisterRecruit } from './registration';
import { wageFor } from './world';

describe('AI financial recovery', () => {
  it('protects small squads, loaned players and human clubs', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const squad = firstTeam(s, 'ash');
    expect(recoveryCandidates(squad.slice(0, 18))).toEqual([]);
    const c = s.clubs.ash;
    c.balance = -50_000_000;
    reviewFinancialDistress(c, 13, 1_000_000);
    expect(recoverAIClub(s, c.id)).toBe(false);
    expect(c.balance).toBe(-50_000_000);
  });
  it('sells only eligible players to funded AI buyers and retains proceeds as cash', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const seller = Object.values(s.clubs).find(c => c.id !== s.userClubId && c.league && recoveryCandidates(firstTeam(s,c.id)).length > 1)!;
    const buyer = Object.values(s.clubs).find(c => c.id !== s.userClubId && c.id !== seller.id && c.league)!;
    for (const c of Object.values(s.clubs)) c.transferBudget = 0;
    buyer.balance = 1_000_000_000; buyer.transferBudget = 500_000_000;
    seller.balance = -500_000_000;
    reviewFinancialDistress(seller, 13, 1_000_000);
    const before = firstTeam(s,seller.id).length;
    expect(recoverAIClub(s,seller.id)).toBe(true);
    const after = firstTeam(s,seller.id).length;
    expect(after).toBeLessThan(before);
    expect(after).toBeGreaterThanOrEqual(Math.max(18,before-2));
    expect(seller.balance).toBeGreaterThan(-500_000_000);
    expect(buyer.balance).toBeLessThan(1_000_000_000);
    expect(seller.transferBudget).toBe(0);
    expect(buyer.balance + seller.balance).toBe(500_000_000);
  });
});

describe('independent window liquidity planning', () => {
  const setup = () => {
    const s = newGame({ seed: 21, userClubId:'ash', managerName:'T', currency:'EUR', experimentalIndependentRollover:true });
    s.today = `${s.year}-07-15`;
    const seller = Object.values(s.clubs).find(c => c.id!==s.userClubId && c.league && openWindow(s,c.country) &&
      recoveryCandidates(firstTeam(s,c.id)).some(p=>['normal','available'].includes(assessAISale(s,p,firstTeam(s,c.id)).stance)))!;
    const candidates = recoveryCandidates(firstTeam(s,seller.id)).filter(p=>['normal','available'].includes(assessAISale(s,p,firstTeam(s,seller.id)).stance));
    const buyer = Object.values(s.clubs).find(c => c.id!==s.userClubId && c.id!==seller.id && c.league && c.country===seller.country &&
      openWindow(s,c.country) && !derbyName(s,seller.id,c.id) &&
      candidates.some(p=>canRegisterRecruit(s,c.id,p,Math.max(p.wage,wageFor(p.ability,c.reputation)))))!;
    for (const c of Object.values(s.clubs)) c.transferBudget=0;
    buyer.balance = 1_000_000_000; buyer.transferBudget=500_000_000; buyer.wageBudget=100_000_000;
    seller.balance=1;
    s.installments=[{clubId:seller.id,perMatchday:100_000_000,remaining:100_000_000,nextDueOn:`${s.year}-07-16`}];
    return {s,seller,buyer};
  };
  it('responds before an overdraft and retains protected squad depth', () => {
    const {s,seller,buyer}=setup();
    const before = firstTeam(s,seller.id).length;
    const result = withSquadIndex(s,()=>recoverIndependentAIClub(s,seller.id,'Test'));
    expect(result.restricted).toBe(true);
    expect(result.sold.length).toBeGreaterThan(0);
    expect(result.sold.length).toBeLessThanOrEqual(2);
    expect(result.sold.every(p=>p.clubId===buyer.id)).toBe(true);
    expect(firstTeam(s,seller.id).length).toBeGreaterThanOrEqual(18);
    expect(seller.balance).toBeGreaterThan(1);
    expect(seller.transferBudget).toBe(0);
    expect(buyer.balance).toBeLessThan(1_000_000_000);
  });
  it('does not create money with no buyers, or restrict a solvent or human club', () => {
    const {s,seller,buyer}=setup();
    buyer.transferBudget=0;
    const result = withSquadIndex(s,()=>recoverIndependentAIClub(s,seller.id,'Test'));
    expect(result.restricted).toBe(true);
    expect(result.sold).toHaveLength(0);
    expect(seller.balance).toBe(1);
    seller.balance=1_000_000_000;
    expect(recoverIndependentAIClub(s,seller.id,'Test').restricted).toBe(false);
    expect(recoverIndependentAIClub(s,s.userClubId,'Test').restricted).toBe(false);
  });
});

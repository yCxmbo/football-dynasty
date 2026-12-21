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
import { contractSeasonYear } from './contract-years';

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
    // Generated clubs start with 22 senior players, so a non-expiring
    // player is normally reluctant to be sold (21 permanent players remain).
    // Construct a specific expiring veteran with equally capable cover.
    const seller = s.clubs.bla;
    expect(openWindow(s,seller.country)).toBeDefined();
    const senior = firstTeam(s,seller.id);
    const player = recoveryCandidates(senior).find(p=>p.pos!=='GK' && senior.some(q=>q.id!==p.id && q.pos===p.pos && !q.loan && !q.preContract))!;
    const cover = senior.find(q=>q.id!==player.id && q.pos===player.pos && !q.loan && !q.preContract)!;
    player.age=27;
    player.potential=player.ability;
    player.contractEnd=contractSeasonYear(s,seller.id);
    cover.ability=player.ability;
    cover.potential=Math.max(cover.potential,cover.ability);
    player.value=5_000_000;
    expect(assessAISale(s,player,senior).stance).toBe('available');
    const buyer = Object.values(s.clubs).find(c => c.id!==s.userClubId && c.id!==seller.id && c.league===seller.league &&
      openWindow(s,c.country) && !derbyName(s,seller.id,c.id) &&
      canRegisterRecruit(s,c.id,player,Math.max(player.wage,wageFor(player.ability,c.reputation))))!;
    expect(buyer).toBeDefined();
    for (const c of Object.values(s.clubs)) c.transferBudget=0;
    buyer.balance = 1_000_000_000; buyer.transferBudget=500_000_000; buyer.wageBudget=100_000_000;
    seller.balance=1;
    s.installments=[{clubId:seller.id,perMatchday:100_000_000,remaining:100_000_000,nextDueOn:`${s.year}-07-16`}];
    return {s,seller,buyer,player};
  };
  it('responds before an overdraft and retains protected squad depth', () => {
    const {s,seller,buyer,player}=setup();
    const before = firstTeam(s,seller.id).length;
    const result = withSquadIndex(s,()=>recoverIndependentAIClub(s,seller.id,'Test'));
    expect(result.restricted).toBe(true);
    expect(result.sold.map(p=>p.id)).toContain(player.id);
    expect(result.sold.length).toBeLessThanOrEqual(2);
    expect(result.sold.every(p=>p.clubId===buyer.id)).toBe(true);
    expect(firstTeam(s,seller.id).length).toBeGreaterThanOrEqual(Math.max(18,before-result.sold.length));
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

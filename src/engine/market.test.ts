import { describe, expect, it } from 'vitest';
import { newGame, playMatchday, squadOf, startNewSeason, totalMatchdays } from './game';
import { currentWeek } from './competitions';
import { aiSaleAssessment, clubRecruitmentStrategy, findTarget, marketFee, promoteAcademySuccessors, spendable, surplusPlayer, tacticalDepthTargets, tacticalRecruitmentBonus } from './market';
import { createRng } from './rng';
import { POS_GROUP } from './ratings';
import { realWorld } from '../data/real';

const real = (seed: number) => newGame({ seed, userClubId: 'eng-everton', managerName: 'T', currency: 'EUR', world: realWorld(), source: 'real' });

describe('transfer market', () => {
  it('rumours before the summer, then big clubs sign players from smaller ones', () => {
    const s = real(31);
    const n = totalMatchdays(s);
    let rumoured = 0;
    for (let i = 0; i < n; i++) {
      playMatchday(s);
      if (!rumoured && currentWeek(s) > s.leagueWeeks - 4) rumoured = (s.rumours ?? []).filter((r) => r.window === 'Summer').length;
    }
    expect(rumoured).toBeGreaterThan(5);
    const before = Object.fromEntries(Object.values(s.players).map((p) => [p.id, p.clubId]));
    const logged = s.records?.deals?.length ?? 0;
    startNewSeason(s);
    const deals = (s.records!.deals ?? []).slice(0, (s.records!.deals ?? []).length - logged).filter((d) => d.season === '2027/28' && d.fromId && d.toId && d.playerId && !d.distress && before[d.playerId] === d.fromId);
    expect(deals.length).toBeGreaterThan(15);
    for (const d of deals) {
      expect(d.toId).not.toBe('eng-everton');
      // a rumoured deal was lined up before the season's end moved reputations (by up to 4 each way)
      expect(s.clubs[d.toId!].reputation).toBeGreaterThanOrEqual(s.clubs[d.fromId!].reputation - (d.rumoured ? 8 : 0));
      const p = s.players[d.playerId!];
      if (p) expect(p.clubId === d.toId || p.clubId === 'free' || before[p.id] !== d.fromId).toBe(true);
    }
    // rumours for the summer are used up (bar any about your players)
    expect((s.rumours ?? []).filter((r) => r.window === 'Summer' && r.fromId !== 'eng-everton')).toEqual([]);
    for (const id of ['eng-liverpool', 'esp-barcelona', 'ned-ajax']) if (s.clubs[id]) expect(squadOf(s, id).filter((p) => p.squad === 'First team').length).toBeGreaterThanOrEqual(18);
  }, 120_000);

  it('a rumour about one of your players becomes a bid once the window opens', () => {
    const s = real(32);
    const p = squadOf(s, 'eng-everton').filter((x) => x.squad === 'First team').sort((a, b) => b.ability - a.ability)[0];
    s.clubs['eng-arsenal'].balance = 500_000_000;
    s.clubs['eng-arsenal'].transferBudget = 250_000_000;
    s.rumours = [{ playerId: p.id, name: p.name, fromId: 'eng-everton', toId: 'eng-arsenal', window: 'Summer', heat: 3 }];
    for (let i = 0; i < 6 && !s.bids.some((b) => b.playerId === p.id); i++) playMatchday(s);
    const bid = s.bids.find((b) => b.playerId === p.id)!;
    expect(bid.fromClubId).toBe('eng-arsenal');
    expect(s.rumours).toEqual([]);
    expect(s.inbox.some((m) => m.subject.startsWith(`Bid for ${p.name}`))).toBe(true);
  });

  it('a release clause caps the fee', () => {
    const s = real(33);
    const p = squadOf(s, 'eng-liverpool')[0];
    p.contractEnd = s.year + 3;
    p.releaseClause = Math.round(p.value * 0.5);
    expect(marketFee(s, p)).toBe(Math.round(p.releaseClause / 100_000) * 100_000);
  });
});

describe('positional AI recruitment', () => {
  it('considers a defensive upgrade even below the ninth-best overall player', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const buyer = s.clubs.ash, seller = s.clubs.bla;
    buyer.reputation = 90; seller.reputation = 50;
    const squad = squadOf(s, buyer.id).filter(p => p.squad === 'First team');
    for (const p of squad) p.ability = POS_GROUP[p.pos] === 'CB' ? 90 : 130;
    const p = squadOf(s, seller.id).find(p => p.squad === 'First team' && p.pos === 'CB')!;
    p.ability = 120; p.value = 1_000_000; p.age = 24;
    delete p.loan; delete p.preContract;
    expect(findTarget(s, createRng(1), buyer.id, [p], 10_000_000)?.id).toBe(p.id);
    p.pos = 'ST';
    expect(findTarget(s, createRng(1), buyer.id, [p], 10_000_000)).toBeUndefined();
  });
  it('releases surplus players rather than the sole remaining positional option', () => {
    const s = newGame({ seed: 22, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const squad = squadOf(s, 'ash').filter(p => p.squad === 'First team');
    const keeper = squad.find(p => p.pos === 'GK')!;
    const rest = squad.filter(p => p.pos !== 'GK');
    keeper.ability = 1;
    const incoming = rest[0];
    const out = surplusPlayer([keeper, ...rest], incoming.id);
    expect(out).toBeDefined();
    expect(out?.id).not.toBe(keeper.id);
    expect(out?.id).not.toBe(incoming.id);
  });
});

describe('formation-aware recruitment', () => {
  it('allocates 22 depth slots according to the manager formation', () => {
    const wide = tacticalDepthTargets('4-3-3');
    const narrow = tacticalDepthTargets('3-5-2');
    const attacking = tacticalDepthTargets('4-2-3-1');
    expect(Object.values(wide).reduce((a, b) => a + b, 0)).toBe(22);
    expect(Object.values(narrow).reduce((a, b) => a + b, 0)).toBe(22);
    expect(narrow.CB).toBe(6);
    expect(wide.CB).toBe(4);
    expect(narrow.ST).toBe(4);
    expect(wide.W).toBe(4);
    expect(narrow.W).toBe(0);
    expect(attacking.DM).toBe(4);
    expect(attacking.AM).toBe(2);
  });
  it('values natural positions in the preferred shape', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const p = squadOf(s, 'bla').find(p => p.pos === 'LW')!;
    expect(tacticalRecruitmentBonus(p, '4-3-3')).toBeGreaterThan(tacticalRecruitmentBonus(p, '3-5-2'));
    expect(tacticalRecruitmentBonus(p, '4-3-3')).toBeCloseTo(1);
  });
});

describe('AI transfer spending discipline', () => {
  it('never treats surplus cash as permission to exceed the approved budget', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const club = s.clubs.bla;
    club.reputation = 60; club.balance = 200_000_000; club.transferBudget = 10_000_000;
    expect(spendable(s, club.id)).toBe(10_000_000);
    club.transferBudget = 0;
    expect(spendable(s, club.id)).toBe(0);
  });
  it('protects reserves and outstanding installment debt before spending', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const club = s.clubs.bla;
    club.reputation = 60; club.balance = 50_000_000; club.transferBudget = 100_000_000;
    expect(spendable(s, club.id)).toBe(16_000_000);
    s.installments.push({ clubId: club.id, toClubId: 'ash', remaining: 20_000_000, perMatchday: 1_000_000 });
    expect(spendable(s, club.id)).toBe(6_000_000);
    club.balance = 30_000_000;
    expect(spendable(s, club.id)).toBe(0);
  });
});


describe('derby-aware recruitment', () => {
  it('excludes a named rival even when the player is an affordable positional upgrade', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    s.clubs.ash.reputation = 90; s.clubs.bla.reputation = 50;
    for (const q of squadOf(s, 'ash').filter(q => q.squad === 'First team')) q.ability = POS_GROUP[q.pos] === 'CB' ? 90 : 130;
    const p = squadOf(s, 'bla').find(q => q.squad === 'First team' && q.pos === 'CB')!;
    p.ability = 120; p.value = 1_000_000; p.age = 24;
    delete p.loan; delete p.preContract;
    s.world = { ...s.world, rivalries: [] };
    expect(findTarget(s, createRng(1), 'ash', [p], 10_000_000)?.id).toBe(p.id);
    s.world = { ...s.world, rivalries: [{ a: 'bla', b: 'ash', name: 'Test derby' }] };
    expect(findTarget(s, createRng(1), 'ash', [p], 10_000_000)).toBeUndefined();
  });
});

describe('retirement-aware transfer decisions', () => {
  it('protects an announced retiree and sole future positional cover from surplus release', () => {
    const s = newGame({ seed: 22, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const squad = squadOf(s, 'ash').filter(p => p.squad === 'First team');
    const [veteran, keeper] = squad.filter(p => p.pos === 'GK');
    const rest = squad.filter(p => p.pos !== 'GK');
    veteran.ability = 1; keeper.ability = 2;
    const out = surplusPlayer([veteran, keeper, ...rest], rest[0].id, new Set([veteran.id]));
    expect(out).toBeDefined();
    expect([veteran.id, keeper.id]).not.toContain(out?.id);
  });

  it('promotes an affordable academy successor once without forcing human promotions', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    s.experimentalIndependentRollover = true;
    const club = s.clubs.bla;
    s.independentDomesticSeasons = { [club.league!]: { year: s.year } };
    const squad = squadOf(s, club.id);
    const keepers = squad.filter(p => p.pos === 'GK' && p.squad === 'First team');
    const veteran = keepers[0];
    const prospect = keepers[1];
    for (const p of squad.filter(p => p.pos === 'GK')) {
      if (p !== veteran) { p.squad = 'U21'; p.age = 19; p.ability = 30; }
    }
    delete veteran.loan; delete veteran.preContract;
    delete prospect.loan; delete prospect.preContract;
    veteran.ability = 110;
    veteran.retirementPlan = { clubId: club.id, country: club.country, season: s.year, announcedOn: '2027-01-03' };
    prospect.ability = 145; prospect.potential = 160;
    club.balance = 100_000_000;
    club.wageBudget = 0;
    expect(promoteAcademySuccessors(s, club.id)).toEqual([]);
    club.wageBudget = 100_000_000;
    expect(promoteAcademySuccessors(s, club.id).map(p => p.id)).toEqual([prospect.id]);
    expect(prospect.squad).toBe('First team');
    expect(prospect.contractEnd).toBe(s.year + 3);
    expect(promoteAcademySuccessors(s, club.id)).toEqual([]);
    expect(promoteAcademySuccessors(s, 'ash')).toEqual([]);
  });
});

describe('strategic AI recruitment', () => {
  it('shortlists feasible wage commitments rather than unaffordable targets', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    s.experimentalIndependentRollover = true;
    const buyer = s.clubs.bla, seller = s.clubs.ash;
    buyer.reputation = 90; seller.reputation = 50;
    buyer.balance = 500_000_000; buyer.transferBudget = 100_000_000;
    s.world = { ...s.world, rivalries: [] };
    const team = squadOf(s, buyer.id);
    for (const p of team.filter(p => p.squad === 'First team')) p.ability = 100;
    buyer.wageBudget = team.reduce((sum, p) => sum + p.wage, 0) + 1_000_000;
    const [affordable, expensive] = squadOf(s, seller.id).filter(p => p.squad === 'First team' && p.pos === 'GK');
    for (const p of [affordable, expensive]) {
      p.ability = 115; p.potential = 130; p.value = 1_000_000; p.age = 24;
      delete p.loan; delete p.preContract;
    }
    affordable.wage = 5_000; expensive.wage = 10_000_000;
    expect(findTarget(s, createRng(1), buyer.id, [expensive, affordable], 10_000_000)?.id).toBe(affordable.id);
    expect(findTarget(s, createRng(1), buyer.id, [expensive], 10_000_000)).toBeUndefined();
    expect(clubRecruitmentStrategy(s, seller.id)).toBeUndefined();
    expect(clubRecruitmentStrategy(s, buyer.id)).toBeDefined();
  });
});

describe('seller-side AI market decisions', () => {
  it('blocks routine approaches for an essential keeper even when the fee is affordable', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    s.experimentalIndependentRollover = true;
    s.clubs.ash.reputation = 90; s.clubs.bla.reputation = 50;
    s.world = { ...s.world, rivalries: [] };
    for (const p of squadOf(s, 'ash').filter(p => p.squad === 'First team')) p.ability = 100;
    const [target, backup, ...extra] = squadOf(s, 'bla').filter(p => p.squad === 'First team' && p.pos === 'GK');
    for (const p of extra) p.squad = 'U21';
    target.ability = 115; target.age = 25; target.value = 1_000_000;
    delete target.loan; delete target.preContract;
    delete backup.loan; delete backup.preContract;
    expect(aiSaleAssessment(s, target)?.stance).toBe('blocked');
    expect(findTarget(s, createRng(1), 'ash', [target], 10_000_000)).toBeUndefined();
    s.experimentalIndependentRollover = false;
    expect(findTarget(s, createRng(1), 'ash', [target], 10_000_000)?.id).toBe(target.id);
  });
});

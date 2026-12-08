import { pName } from './namesakes';
import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { contestFor, maybeContest, offerScore, settleContests, rivalCanAfford, rivalRecruitmentNeed } from './contests';
import { newGame } from './game';
import { askingPrice, expectedRole, makeOffer, wageDemand, type OfferTerms } from './transfers';
import { FREE_AGENT } from './types';

const game = (seed = 91) => {
  const w = builtinWorld();
  const s = newGame({ seed, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
  s.today = s.calendar[0].date; // pre-season: the window is open
  s.clubs[s.userClubId].transferBudget = 400_000_000;
  s.clubs[s.userClubId].wageBudget = 50_000_000;
  return s;
};
const terms = (s: ReturnType<typeof game>, p: ReturnType<typeof game>['players'][string], fee: number): OfferTerms => ({ fee, upfront: 100, months: 0, appearanceFee: 0, goalBonus: 0, sellOn: 0, wage: Math.round(wageDemand(s, p) * 1.1), years: 3, signingBonus: 0, releaseClause: 0, agentFee: 0, role: expectedRole(s, p), contractType: 'full-time' });
const others = (s: ReturnType<typeof game>) => Object.values(s.players).filter((p) => p.clubId !== s.userClubId && p.clubId !== FREE_AGENT && s.clubs[p.clubId]?.league && !p.loan);
const nextDays = (s: ReturnType<typeof game>, n: number) => { s.today = new Date(Date.parse(s.today! + 'T12:00:00Z') + n * 86_400_000).toISOString().slice(0, 10); };

describe('bidding wars', () => {
  it('stars draw rival bids now and then; cheap squad players never do', () => {
    const s = game();
    // Isolate contest propensity from the changing transfer economy: give
    // computer clubs enough budget to compete for the selected stars.
    for (const club of Object.values(s.clubs)) if (club.id !== s.userClubId) { club.transferBudget = 500_000_000; club.wageBudget = 50_000_000; }
    const stars = others(s).filter((p) => p.value >= 30_000_000).slice(0, 40);
    const cheap = others(s).filter((p) => p.value < 3_000_000).slice(0, 40);
    const n = stars.filter((p) => maybeContest(s, p, terms(s, p, askingPrice(s, p)), askingPrice(s, p))).length;
    expect(n).toBeGreaterThan(4);
    expect(n).toBeLessThan(stars.length);
    expect(cheap.filter((p) => maybeContest(s, p, terms(s, p, askingPrice(s, p)), askingPrice(s, p))).length).toBe(0);
  });

  it('does not create rival bids when no computer club can afford the asking price', () => {
    const s = game();
    for (const club of Object.values(s.clubs)) if (club.id !== s.userClubId) club.transferBudget = 0;
    const stars = others(s).filter((p) => p.value >= 30_000_000).slice(0, 40);
    expect(stars.length).toBeGreaterThan(0);
    for (const p of stars) {
      const ask = askingPrice(s, p);
      expect(maybeContest(s, p, terms(s, p, ask), ask)).toBeUndefined();
    }
  });

  it('an offer that would be accepted can start a war; the player then chooses, and the result is explained', () => {
    const s = game();
    let war;
    for (const p of others(s).filter((x) => x.value >= 25_000_000)) {
      const r = makeOffer(s, p.id, terms(s, p, askingPrice(s, p)));
      if (r.status === 'counter' && contestFor(s, p.id)) { war = contestFor(s, p.id); break; }
      if (r.status === 'accepted') continue;
    }
    expect(war).toBeDefined();
    const p = s.players[war!.playerId];
    expect(s.inbox[0].subject).toBe(`Bidding war for ${pName(p)}`); // tagged if another player has his name
    nextDays(s, 3);
    settleContests(s);
    expect(contestFor(s, p.id)).toBeUndefined();
    expect(s.inbox[0].subject.startsWith(`${pName(p)} chooses `)).toBe(true);
    expect(p.clubId === s.userClubId || war!.rivals.some((r) => r.clubId === p.clubId)).toBe(true);
  });

  it('does not complete a pending offer if its signing costs or wages become unaffordable', () => {
    for (const reason of ['cash', 'wages'] as const) {
      const s = game();
      const p = others(s).find((x) => x.value >= 20_000_000)!;
      const o = { ...terms(s, p, askingPrice(s, p)), signingBonus: 1_000_000 };
      s.contests = { [p.id]: { playerId: p.id, terms: o, rivals: [], started: s.today!, until: s.today! } };
      if (reason === 'cash') s.clubs[s.userClubId].transferBudget = o.fee;
      else s.clubs[s.userClubId].wageBudget = 0;
      const budget = s.clubs[s.userClubId].transferBudget;
      const original = p.clubId;
      settleContests(s);
      expect(p.clubId).toBe(original);
      expect(s.clubs[s.userClubId].transferBudget).toBe(budget);
      expect(s.inbox[0].subject).toContain('falls through');
    }
  });

  it('prioritizes positional shortages and checks rival fee and wage limits', () => {
    const s = game(), p = others(s)[0];
    const club = Object.values(s.clubs).find(c => c.league && c.id !== s.userClubId && c.id !== p.clubId)!;
    const squad = Object.values(s.players).filter(q => q.clubId === club.id && q.squad === 'First team');
    for (const q of squad) q.ability = 1;
    expect(rivalRecruitmentNeed(s, p, club.id)).toBe(3);
    for (const q of squad.slice(0, 2)) { q.pos = p.pos; q.ability = p.ability; }
    expect(rivalRecruitmentNeed(s, p, club.id)).toBe(1);
    club.transferBudget = 10_000_000;
    club.wageBudget = 50_000_000;
    const r = { clubId: club.id, fee: 9_000_000, wage: p.wage, maxFee: 9_500_000 };
    expect(rivalCanAfford(s, p, r)).toBe(true);
    expect(rivalCanAfford(s, p, { ...r, fee: 9_600_000 })).toBe(false);
    club.wageBudget = 0;
    expect(rivalCanAfford(s, p, r)).toBe(false);
  });

  it('honors the rival wage offer if the rival wins', () => {
    const s = game(), p = others(s)[0];
    const club = Object.values(s.clubs).find(c => c.league && c.id !== s.userClubId && c.id !== p.clubId)!;
    club.transferBudget = 100_000_000; club.wageBudget = 50_000_000;
    const wage = 1_000_000;
    s.clubs[s.userClubId].wageBudget = 0;
    s.contests = { [p.id]: { playerId: p.id, terms: terms(s, p, askingPrice(s, p)), rivals: [{ clubId: club.id, fee: 1_000_000, wage }], started: s.today!, until: s.today! } };
    settleContests(s);
    expect(p.clubId).toBe(club.id);
    expect(p.wage).toBe(wage);
  });

  it('the player picks the best offer: better wages and a bigger role win him over', () => {
    const s = game();
    const p = others(s).find((x) => x.value >= 20_000_000)!;
    const low = offerScore(s, p, s.userClubId, wageDemand(s, p) * 0.8, 'Squad player');
    const high = offerScore(s, p, s.userClubId, wageDemand(s, p) * 1.3, 'Star player');
    expect(high).toBeGreaterThan(low);
  });
});


describe('derby-aware bidding wars', () => {
  it('revalidates rivalry eligibility for a previously affordable AI bid', () => {
    const s = game(), p = others(s)[0];
    const club = Object.values(s.clubs).find(c => c.league && c.id !== s.userClubId && c.id !== p.clubId)!;
    club.transferBudget = 100_000_000; club.wageBudget = 50_000_000;
    const bid = { clubId: club.id, fee: 1_000_000, wage: p.wage };
    s.world = { ...s.world, rivalries: [] };
    expect(rivalCanAfford(s, p, bid)).toBe(true);
    s.world = { ...s.world, rivalries: [{ a: club.id, b: p.clubId, name: 'Test derby' }] };
    expect(rivalCanAfford(s, p, bid)).toBe(false);
    const original = p.clubId;
    s.clubs[s.userClubId].wageBudget = 0;
    s.contests = { [p.id]: { playerId: p.id, terms: terms(s, p, askingPrice(s, p)), rivals: [bid], started: s.today!, until: s.today! } };
    settleContests(s);
    expect(p.clubId).toBe(original);
    expect(club.transferBudget).toBe(100_000_000);
  });
});

import { describe, expect, it } from 'vitest';
import { currentWeek } from './competitions';
import { advanceDay, newGame, playMatchday, squadOf, startNewSeason, today, totalMatchdays } from './game';
import { askingPrice, expectedRole, makeOffer, payInstallments, renewContract, respondToBid, startScouting, toggleTransferList, wageDemand, windowOpen, valuationContext, sellerStrategy, sellerCounteroffer, effectiveFee, type OfferTerms } from './transfers';
import { FREE_AGENT, type GameState, type Player } from './types';

const game = () => newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
const target = (s: GameState) => squadOf(s, 'bla').filter((p) => p.squad === 'First team').sort((a, b) => a.ability - b.ability)[5];
function terms(s: GameState, p: Player, over: Partial<OfferTerms> = {}): OfferTerms {
  return { fee: askingPrice(s, p), upfront: 100, months: 0, appearanceFee: 0, goalBonus: 0, sellOn: 0, wage: wageDemand(s, p), years: 3, signingBonus: 0, releaseClause: 0, agentFee: 0, role: expectedRole(s, p), contractType: 'full-time', ...over };
}
/** Plays on until the given league week (the calendar also holds cup midweeks). */
const playTo = (s: GameState, week: number) => { while (currentWeek(s) < week) playMatchday(s); };

describe('transfer windows', () => {
  // the builtin world uses the common European dates: summer to 1 September, winter 1 January to 2 February
  const dayTo = (s: GameState, iso: string) => { while (today(s) < iso) advanceDay(s); };
  it('summer window open at the start, closed after 1 September, open in January, closed after 2 February', () => {
    const s = game();
    expect(windowOpen(s)).toBe(true);
    dayTo(s, `${s.year}-09-01`); expect(windowOpen(s)).toBe(true);
    dayTo(s, `${s.year}-09-02`); expect(windowOpen(s)).toBe(false);
    dayTo(s, `${s.year + 1}-01-01`); expect(windowOpen(s)).toBe(true);
    dayTo(s, `${s.year + 1}-02-03`); expect(windowOpen(s)).toBe(false);
    expect(s.inbox.some((m) => m.subject.startsWith('Deadline day'))).toBe(true);
    expect(s.inbox.some((m) => m.subject === 'The winter window is open')).toBe(true);
  }, 60_000);
  it('offers are refused while the window is closed', () => {
    const s = game(); dayTo(s, `${s.year}-09-10`);
    const p = target(s);
    expect(makeOffer(s, p.id, terms(s, p)).status).toBe('rejected');
    expect(s.players[p.id].clubId).toBe('bla');
  });
});

describe('buying', () => {
  it('a fair offer on asking price and wage demand completes the transfer and charges the budget', () => {
    const s = game();
    const p = target(s);
    const budget = s.clubs.ash.transferBudget;
    const t = terms(s, p);
    const r = makeOffer(s, p.id, t);
    expect(r.status).toBe('accepted');
    expect(s.players[p.id].clubId).toBe('ash');
    expect(s.clubs.ash.transferBudget).toBe(budget - t.fee);
    expect(s.players[p.id].wage).toBe(t.wage);
  });
  it('a low offer gets a counter, a very low one a rejection', () => {
    const s = game();
    const p = target(s);
    const ask = askingPrice(s, p);
    expect(makeOffer(s, p.id, terms(s, p, { fee: Math.round(ask * 0.8) })).status).toBe('counter');
    expect(makeOffer(s, p.id, terms(s, p, { fee: Math.round(ask * 0.3) })).status).toBe('rejected');
    expect(s.players[p.id].clubId).toBe('bla');
  });
  it('the player rejects a wage well below his demand', () => {
    const s = game();
    const p = target(s);
    const r = makeOffer(s, p.id, terms(s, p, { wage: Math.round(wageDemand(s, p) * 0.6) }));
    expect(r.status).toBe('rejected');
    expect(r.message).toMatch(/wants at least [\d,]+ per week/);
  });
  it('the board blocks deals over the transfer budget', () => {
    const s = game();
    s.clubs.ash.transferBudget = 1000;
    const p = target(s);
    expect(makeOffer(s, p.id, terms(s, p)).message).toMatch(/board refuses/);
  });
  it('rejects invalid financial terms without moving the player or charging the club', () => {
    const s = game(), p = target(s);
    const budget = s.clubs.ash.transferBudget;
    for (const over of [{ fee: -100 }, { wage: NaN }, { upfront: 120 }, { upfront: 50, months: 0 }, { years: 0 }, { sellOn: 101 }, { swapPlayerId: 'missing' }]) {
      expect(makeOffer(s, p.id, terms(s, p, over)).status).toBe('rejected');
      expect(p.clubId).toBe('bla');
      expect(s.clubs.ash.transferBudget).toBe(budget);
    }
  });
  it('installments are paid each matchday', () => {
    const s = game();
    const p = target(s);
    expect(makeOffer(s, p.id, terms(s, p, { fee: Math.round(askingPrice(s, p) * 1.1), upfront: 50, months: 6 })).status).toBe("accepted");
    expect(s.installments.length).toBe(1);
    const before = s.installments[0].remaining;
    playTo(s, 2);
    expect(s.installments[0]?.remaining ?? 0).toBeLessThan(before);
  });
});

describe('scouting', () => {
  it('knowledge rises each matchday until a full report arrives', () => {
    const s = game();
    const p = target(s);
    expect(startScouting(s, p.id)).toBeNull();
    playTo(s, 4); // three league weeks of scouting: 25% + 3 × 25%
    expect(s.knowledge[p.id]).toBe(100);
    expect(s.scouting).not.toContain(p.id);
    expect(s.inbox.some((m) => m.subject.startsWith('Full report'))).toBe(true);
  });
});

describe('selling', () => {
  it('transfer-listed players attract bids; accepting moves the player and pays the club', () => {
    const s = game();
    const mine = squadOf(s, 'ash').filter((p) => p.squad === 'First team').slice(0, 6);
    mine.forEach((p) => toggleTransferList(s, p.id));
    for (let i = 0; i < 6 && !s.bids.length; i++) playMatchday(s);
    expect(s.bids.length).toBeGreaterThan(0);
    const bid = s.bids[0];
    const balance = s.clubs.ash.balance;
    respondToBid(s, bid.id, true);
    expect(s.players[bid.playerId].clubId).toBe(bid.fromClubId);
    expect(s.clubs.ash.balance).toBe(balance + Math.round((bid.fee * (bid.upfront ?? 100)) / 100)); // the rest comes in instalments
  });
});

describe('contracts', () => {
  it('unrenewed contracts run out at season end; renewed ones stay', () => {
    const s = game();
    const ft = squadOf(s, 'ash').filter((p) => p.squad === 'First team');
    const [leaver, keeper] = ft;
    leaver.contractEnd = s.year; keeper.contractEnd = s.year;
    // renew while it's still possible (before anyone else can talk to him), then play the season out
    keeper.morale = 'ok';
    expect(renewContract(s, keeper.id, Math.round(wageDemand(s, keeper, true) * 1.05), 3)).toBeNull();
    for (let i = 0, n = totalMatchdays(s); i < n; i++) playMatchday(s);
    startNewSeason(s);
    expect(s.players[keeper.id]?.clubId).toBe('ash');
    const gone = s.players[leaver.id];
    expect(!gone || gone.clubId !== 'ash').toBe(true);
    if (gone) expect([FREE_AGENT, ...Object.keys(s.clubs)]).toContain(gone.clubId);
  });
});

describe('dynamic asking-price context', () => {
  it('prices longer contracts and established good form above expiring contracts and poor form', () => {
    const s = game(), p = target(s);
    p.contractEnd = s.year + 4;
    p.current = { ...p.current, apps: 10, ratingSum: 80 };
    const strong = askingPrice(s, p);
    expect(valuationContext(s, p).contract).toBe(1.06);
    expect(valuationContext(s, p).form).toBeCloseTo(1.09);
    p.current.ratingSum = 55;
    expect(valuationContext(s, p).form).toBeCloseTo(0.94);
    expect(askingPrice(s, p)).toBeLessThan(strong);
    p.contractEnd = s.year;
    expect(valuationContext(s, p).contract).toBe(0.6);
    expect(askingPrice(s, p)).toBeLessThan(strong);
  });
  it('does not overreact to a small performance sample and discounts listed or financially pressured sales', () => {
    const s = game(), p = target(s);
    p.current = { ...p.current, apps: 2, ratingSum: 20 };
    expect(valuationContext(s, p).form).toBe(1);
    const before = askingPrice(s, p);
    s.transferListedAI = [p.id];
    s.clubs[p.clubId].balance = -1_000_000;
    expect(valuationContext(s, p).listed).toBe(0.8);
    expect(valuationContext(s, p).debt).toBe(0.94);
    expect(askingPrice(s, p)).toBeLessThan(before);
  });
  it('adds a modest prospect premium without altering the underlying player value', () => {
    const s = game(), p = target(s);
    const value = p.value;
    p.age = 20; p.ability = 100; p.potential = 140;
    expect(valuationContext(s, p).prospect).toBe(1.05);
    askingPrice(s, p);
    expect(p.value).toBe(value);
    p.clubId = FREE_AGENT;
    expect(askingPrice(s, p)).toBe(0);
  });
});

describe('selling-club negotiation strategies', () => {
  it('protects players without credible replacements but makes listed players easier to buy', () => {
    const s = game(), p = target(s);
    p.contractEnd = s.year + 3;
    p.squad = 'First team';
    p.ability = 200;
    s.transferListedAI = [];
    for (const q of squadOf(s, p.clubId)) if (q.id !== p.id) q.ability = 70;
    const protective = sellerStrategy(s, p);
    expect(protective.stance).toBe('protective');
    expect(protective.alternatives).toBe(0);
    expect(protective.acceptance).toBeGreaterThan(1);
    s.transferListedAI = [p.id];
    const open = sellerStrategy(s, p);
    expect(open.stance).toBe('open');
    expect(open.acceptance).toBeLessThan(protective.acceptance);
    expect(open.patience).toBeGreaterThan(protective.patience);
  });

  it('uses greater patience when the selling club is under financial pressure and has cover', () => {
    const s = game(), p = target(s);
    p.contractEnd = s.year + 3;
    s.transferListedAI = [];
    const q = squadOf(s, p.clubId).find((q) => q.id !== p.id && q.squad === 'First team')!;
    q.pos = p.pos; q.ability = p.ability;
    delete q.loan;
    s.clubs[p.clubId].balance = 1_000_000;
    expect(sellerStrategy(s, p).stance).toBe('balanced');
    s.clubs[p.clubId].balance = -1_000_000;
    expect(sellerStrategy(s, p).stance).toBe('open');
    expect(sellerStrategy(s, p).patience).toBe(5);
  });

  it('does not consume seller patience when only the player rejects the wage', () => {
    const s = game(), p = target(s);
    s.transferListedAI = [p.id];
    p.age = 25;
    const offer = terms(s, p, { wage: 0 });
    for (let i = 0; i < 5; i++) {
      const r = makeOffer(s, p.id, offer);
      expect(r.status).toBe('rejected');
      expect(r.message).toMatch(/wants at least [\d,]+ per week/);
    }
    expect(s.negotiations[p.id].attempts).toBe(0);
    expect(s.negotiations[p.id].blockedUntilWindow).toBeFalsy();
  });
});

describe('structured seller counteroffers', () => {
  it('offers an adequate package with shorter installments for a seller in debt', () => {
    const s = game(), p = target(s);
    s.clubs[p.clubId].balance = -1_000_000;
    s.transferListedAI = [p.id];
    const ask = askingPrice(s, p);
    const original = terms(s, p, { fee: Math.round(ask * 0.8), upfront: 40, months: 24, appearanceFee: 100_000, sellOn: 5 });
    const proposal = sellerCounteroffer(s, p, original);
    expect(proposal.upfront).toBe(80);
    expect(proposal.months).toBe(6);
    expect(proposal.appearanceFee).toBe(original.appearanceFee);
    expect(proposal.sellOn).toBe(original.sellOn);
    expect(effectiveFee({ ...original, ...proposal }, p.value)).toBeGreaterThanOrEqual(ask * sellerStrategy(s, p).acceptance);
  });

  it('persists the proposed payment structure with the negotiation response', () => {
    const s = game(), p = target(s);
    s.transferListedAI = [p.id];
    const ask = askingPrice(s, p);
    const r = makeOffer(s, p.id, terms(s, p, { fee: Math.round(ask * 0.8), upfront: 50, months: 12 }));
    expect(r.status).toBe('counter');
    expect(r.counterTerms).toBeDefined();
    expect(r.counterTerms?.upfront).toBeGreaterThanOrEqual(60);
    expect(r.counter).toBe(r.counterTerms?.fee);
    expect(s.negotiations[p.id].lastResponse?.counterTerms).toEqual(r.counterTerms);
    expect(p.clubId).toBe('bla');
  });
});

describe('installment cash accounting', () => {
  it('transfers cash to the seller only when each installment is paid', () => {
    const s = game(), p = target(s);
    const buyer = s.clubs.ash, seller = s.clubs[p.clubId];
    const beforeBuyer = buyer.balance, beforeSeller = seller.balance, beforeBudget = seller.transferBudget;
    const o = terms(s, p, { fee: Math.round(askingPrice(s, p) * 1.1), upfront: 50, months: 6 });
    expect(makeOffer(s, p.id, o).status).toBe('accepted');
    const now = Math.round(o.fee * 0.5);
    expect(buyer.balance).toBe(beforeBuyer - now);
    expect(seller.balance).toBe(beforeSeller + now);
    expect(seller.transferBudget).toBe(beforeBudget + Math.round(now * 0.5));
    expect(s.installments[0].toClubId).toBe(seller.id);
    for (let i = 0; i < 30; i++) payInstallments(s);
    expect(s.installments).toHaveLength(0);
    expect(buyer.balance).toBe(beforeBuyer - o.fee);
    expect(seller.balance).toBe(beforeSeller + o.fee);
    expect(buyer.balance + seller.balance).toBe(beforeBuyer + beforeSeller);
  });
  it('does not credit legacy seller payments a second time', () => {
    const s = game();
    const before = s.clubs.bla.balance;
    s.installments.push({ clubId: 'ash', perMatchday: 100, remaining: 100 });
    payInstallments(s);
    expect(s.clubs.bla.balance).toBe(before);
    expect(s.installments).toHaveLength(0);
  });
});


describe('rival transfer negotiations', () => {
  it('raises the asking price for a named rival without changing market value', () => {
    const s = game(), p = target(s);
    s.world = { ...s.world, rivalries: [] };
    const normal = askingPrice(s, p), value = p.value;
    s.world = { ...s.world, rivalries: [{ a: 'bla', b: 'ash', name: 'Test derby' }] };
    expect(askingPrice(s, p)).toBeGreaterThan(normal);
    expect(p.value).toBe(value);
  });
  it('requires improved personal terms even when a release clause is met', () => {
    const s = game(), p = target(s);
    s.world = { ...s.world, rivalries: [{ a: 'ash', b: 'bla', name: 'Test derby' }] };
    p.age = 25;
    p.releaseClause = 100_000;
    const budget = s.clubs.ash.transferBudget;
    const result = makeOffer(s, p.id, terms(s, p, { fee: 100_000, wage: wageDemand(s, p) }));
    expect(result.status).toBe('rejected');
    expect(result.message).toContain('reluctant to join a rival club');
    expect(p.clubId).toBe('bla');
    expect(s.clubs.ash.transferBudget).toBe(budget);
  });
});

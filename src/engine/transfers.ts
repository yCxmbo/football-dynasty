import { weeklyDue } from './calendar-obligations';
import { noticeTransferInterest, rejectTransferInterest } from './transfer-interest';
import { settleContractRequest } from './contract-requests';
import { contractSeasonYear, newContractEnd } from './contract-years';
import { derbyName } from './rivalries';
import { aiRenewalYears } from './ai-wages';
import { aiOwnerPolicy } from './owner-policy';
import { inAdministration } from './distress';
import { pName } from './namesakes';
import { transferPriority, preferenceWageFactor, loyaltyWageFactor } from './transfer-preferences';
import { maybeContest, raiseInContest } from './contests';
import { goalWageFactor } from './goals';
import { isHuman, otherCtx } from './humans';
import { noteJoined, squadOf, wageBillOf } from './index';
import { aiSaleAssessment, marketFee, spendable } from './market';
import { scoutPerMatchday } from './staff';
import {BASE_SCOUTING_KNOWLEDGE,effectiveKnowledge,recordScoutingIntel} from './scouting-intel';
import { afterTransfer } from './achievements';
import { fansOnTransfer } from './fans';
import { signingBlocked } from './rules';
import { feederPrice } from './affiliates';
import { dealExperience, priceFactor, wageFactor } from './manager';
import { addClause, agentDemand, bidTerms, buyBackFor, settleSale } from './deals';
import { recordTransfer } from './records';
import { honourPreContract, preContracts, triggerClauses, wantsOut } from './contracts';
/* Transfers, scouting and contracts. Pure functions over GameState (mutating the draft). */
import { clamp, POS_GROUP } from './ratings';
import { dateOf, nextWindow, openWindow, windowsFor } from './windows';
import { createRng } from './rng';
import { FREE_AGENT, type Bid, type GameState, type OfferResponse, type Player } from './types';
import { seasonLabel } from './types';
import { wageFor } from './world';
import { adjustRelationship, agentOf, agentOffer, agentPriceFactor, agentWageFactor } from './agents';

export const MAX_SCOUTING = 5;
export const SCOUT_PER_MATCHDAY = 25;
export const BASE_KNOWLEDGE = BASE_SCOUTING_KNOWLEDGE;
export const SQUAD_ROLES = ['Star player', 'Important player', 'Regular starter', 'Squad player', 'Fringe player', 'Hot prospect', 'Youngster'] as const;
export type SquadRole = (typeof SQUAD_ROLES)[number];

/* ---------- windows ---------- */
/** Your transfer window follows your club's country, on real dates (see windows.ts). */
export function windowOpen(s: GameState) {
  return !!openWindow(s, s.clubs[s.userClubId]?.country);
}
const day = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
export function windowLabel(s: GameState) {
  const c = s.clubs[s.userClubId]?.country;
  const w = openWindow(s, c);
  if (w) return w.to === dateOf(s) ? `Deadline day: the ${w.label} closes tonight` : `The ${w.label} is open until ${day(w.to)}`;
  const n = nextWindow(s, c);
  return n ? `Window closed. The ${n.label} opens on ${day(n.from)}.` : 'Window closed. The summer window opens after the season.';
}

/* ---------- helpers ---------- */
export const clubName = (s: GameState, id: string) => (id === FREE_AGENT ? 'Free agent' : s.clubs[id]?.name ?? 'Unknown club');
export const isFree = (p: Player) => p.clubId === FREE_AGENT;
export const userSquad = (s: GameState) => Object.values(s.players).filter((p) => p.clubId === s.userClubId);
export const wageBill = (s: GameState, clubId = s.userClubId) => wageBillOf(s,clubId);

export function knowledgeOf(s: GameState, p: Player) {
  return effectiveKnowledge(s,p);
}

/** Ability/potential as the user sees them: ranges that narrow as knowledge grows. */
export function seenRange(value: number, knowledge: number, floor = 1) {
  const spread = Math.round((100 - knowledge) * 0.35);
  return [clamp(value - spread, floor, 200), clamp(value + spread, floor, 200)] as [number, number];
}

/** Rank by ability among the club's first team (1 = best). */
function rankAt(s: GameState, p: Player, clubId: string) {
  return 1 + squadOf(s, clubId).filter((x) => x.squad === 'First team' && x.id !== p.id && x.ability > p.ability).length;
}

/** The role the player expects at the user's club. */
export function expectedRole(s: GameState, p: Player): SquadRole {
  const r = rankAt(s, p, s.userClubId);
  if (p.age <= 19 && r > 11) return p.potential - p.ability > 30 ? 'Hot prospect' : 'Youngster';
  return r <= 3 ? 'Star player' : r <= 7 ? 'Important player' : r <= 11 ? 'Regular starter' : r <= 16 ? 'Squad player' : 'Fringe player';
}

/** Weekly wage the player wants to join or stay. */
const hashText = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

export function wageDemand(s: GameState, p: Player, renewing = false) {
  const club = s.clubs[s.userClubId];
  const fromRep = isFree(p) ? club.reputation : s.clubs[p.clubId]?.reputation ?? club.reputation;
  let w = wageFor(p.ability, Math.max(club.reputation, fromRep));
  if (!renewing && fromRep > club.reputation) w *= 1 + (fromRep - club.reputation) / 40; // a step down costs more
  if (!renewing) w *= 1.1;
  if (renewing && p.morale === 'low') w *= 1.15;
  if (p.age >= 32) w *= 0.85;
  const goodwill = renewing ? goalWageFactor(s, p) : 1; // he met his goal last season: a little less, even on the floor
  w *= wageFactor(s) * agentWageFactor(s, p, renewing) * goodwill;
  return Math.max(Math.round(p.wage * (renewing ? 1.05 * goodwill : 1.15)), Math.round(w / 500) * 500);
}

/** Selling-club leverage beyond the underlying market value and squad rank.
 * Age and potential are already reflected in p.value, so keep additional
 * development premiums small. Form uses a minimum sample of appearances.
 */
export function valuationContext(s: GameState, p: Player) {
  const years = p.contractEnd - contractSeasonYear(s, p.loan?.from ?? p.clubId);
  const contract = years <= 0 ? 0.60 : years === 1 ? 0.92 : years >= 3 ? 1.06 : 1;
  const form = p.current.apps >= 8 ? clamp(1 + (p.current.ratingSum / p.current.apps - 6.5) * 0.06, 0.94, 1.09) : 1;
  const prospect = p.age <= 21 && p.potential - p.ability >= 25 ? 1.05 : 1;
  const listed = s.transferListedAI?.includes(p.id) ? 0.80 : 1;
  const unsettled = wantsOut(s, p) ? 0.95 : 1;
  const seller = s.clubs[p.clubId];
  const debt = seller && seller.balance < 0 ? 0.94 : 1;
  return { contract, form, prospect, listed, unsettled, debt };
}

/** Fee the selling club asks. 0 for free agents. */
export function askingPrice(s: GameState, p: Player) {
  if (isFree(p)) return 0;
  const r = rankAt(s, p, p.clubId);
  const importance = p.squad !== 'First team' ? 1.2 : r <= 5 ? 1.6 : r <= 11 ? 1.35 : 1.1;
  const context = valuationContext(s, p);
  const rivalry = derbyName(s, p.clubId, s.userClubId) ? 1.5 : 1;
  const leverage = Object.values(context).reduce((a, b) => a * b, rivalry);
  return Math.max(100000, Math.round((p.value * importance * leverage * priceFactor(s) * feederPrice(s, p) * agentPriceFactor(s, p)) / 100000) * 100000);
}

/* ---------- scouting ---------- */
export function startScouting(s: GameState, playerId: string): string | null {
  if (s.scouting.includes(playerId)) return null;
  if (s.scouting.length >= MAX_SCOUTING) return `Your scouts are busy. Stop scouting someone first (max ${MAX_SCOUTING}).`;
  s.scouting.push(playerId);
  if (!s.shortlist.includes(playerId)) s.shortlist.push(playerId);
  return null;
}
export function stopScouting(s: GameState, playerId: string) { s.scouting = s.scouting.filter((id) => id !== playerId); }
export function toggleShortlist(s: GameState, playerId: string) {
  s.shortlist = s.shortlist.includes(playerId) ? s.shortlist.filter((id) => id !== playerId) : [...s.shortlist, playerId];
}

/* ---------- offers ---------- */
export interface OfferTerms {
  fee: number; upfront: number; months: number; appearanceFee: number; goalBonus: number; sellOn: number;
  wage: number; years: number; signingBonus: number; releaseClause: number; agentFee: number; role: SquadRole; contractType: 'full-time' | 'part-time' | 'youth';
  /** One of your players, going the other way as part of the fee. */
  swapPlayerId?: string;
}

/** Club's view of the deal: what the fee is worth to them now. */
export function effectiveFee(o: OfferTerms, value: number) {
  return o.fee * (0.85 + 0.15 * (o.upfront / 100)) + (o.appearanceFee + o.goalBonus) * 0.35 + (o.sellOn / 100) * value * 0.5;
}

/** Minimum weekly wage that satisfies the current personal terms. */
export function counterWage(want: number, o: Pick<OfferTerms, 'signingBonus' | 'years'>, agentPaid: boolean) {
  return Math.max(0, Math.ceil((want * 0.95 / (agentPaid ? 1.1 : 1) - o.signingBonus / (52 * o.years)) / 100) * 100);
}

export type OfferOutcome = OfferResponse & { done?: boolean };

/** Revalidate financial and player eligibility at submission and delayed settlement.
 * Do not mutate negotiations or budgets here.
 */
export function offerBlocked(s: GameState, p: Player, o: OfferTerms): string | undefined {
  const restriction = signingBlocked(s, p.age);
  if (restriction) return restriction;
  const amounts = [o.fee, o.appearanceFee, o.goalBonus, o.wage, o.signingBonus, o.releaseClause, o.agentFee];
  if (amounts.some((v) => !Number.isFinite(v) || v < 0)) return 'Invalid transfer amounts.';
  if (!Number.isFinite(o.upfront) || o.upfront < 0 || o.upfront > 100 ||
      !Number.isFinite(o.sellOn) || o.sellOn < 0 || o.sellOn > 100 ||
      !Number.isInteger(o.years) || o.years < 1 || o.years > 5 ||
      !Number.isFinite(o.months) || o.months < 0 || (o.fee > 0 && o.upfront < 100 && o.months <= 0)) return 'Invalid transfer terms.';
  if (p.clubId === s.userClubId || isHuman(s, p.clubId) || p.loan || p.preContract) return 'The player is no longer available for this transfer.';
  if (o.swapPlayerId && (isFree(p) || swapValue(s, o.swapPlayerId, p.clubId) <= 0)) return 'The proposed swap player is no longer available.';
  const club = s.clubs[s.userClubId];
  const dueNow = Math.round(o.fee * o.upfront / 100) + o.signingBonus + o.agentFee;
  if (dueNow > club.transferBudget) return 'The board refuses: the money due now is more than your transfer budget.';
  if (o.wage > club.wageBudget - wageBill(s)) return 'The board refuses: this wage would take you over the wage budget.';
  return undefined;
}

/** Seller's negotiating stance, separate from its advertised asking price.
 * Count credible permanent first-team alternatives in the player's position group.
 * Listed or expiring players are easier to negotiate for; protect thin squads otherwise.
 */
export function sellerStrategy(s: GameState, p: Player) {
  const listed = !!s.transferListedAI?.includes(p.id);
  const expiring = p.contractEnd <= contractSeasonYear(s, p.loan?.from ?? p.clubId);
  const debt = (s.clubs[p.clubId]?.balance ?? 0) < 0;
  const alternatives = squadOf(s, p.clubId).filter((q) => q.id !== p.id && q.squad === 'First team' &&
    !q.loan && POS_GROUP[q.pos] === POS_GROUP[p.pos] && q.ability >= p.ability * 0.8).length;
  const sale = aiSaleAssessment(s, p);
  if (sale?.stance === 'blocked' || sale?.stance === 'reluctant') return { stance: 'protective' as const, acceptance: 1.12, rejection: 0.80, patience: 3, alternatives };
  if (sale?.stance === 'available') return { stance: 'open' as const, acceptance: 0.88, rejection: 0.58, patience: 6, alternatives };
  if (listed || expiring) return { stance: 'open' as const, acceptance: 0.90, rejection: 0.60, patience: 6, alternatives };
  if (p.squad === 'First team' && alternatives === 0) return { stance: 'protective' as const, acceptance: 1.08, rejection: 0.78, patience: 3, alternatives };
  if (debt) return { stance: 'open' as const, acceptance: 0.93, rejection: 0.65, patience: 5, alternatives };
  return { stance: 'balanced' as const, acceptance: 0.97, rejection: 0.70, patience: 4, alternatives };
}

/** A counteroffer keeps existing conditional terms and swap credit, but
 * proposes cash and payment timing sufficient for the seller's valuation.
 * This is a proposal, not a guarantee of board or player approval.
 */
export function sellerCounteroffer(s: GameState, p: Player, o: OfferTerms, ask = askingPrice(s, p), strategy = sellerStrategy(s, p)) {
  const cashPriority = (s.clubs[p.clubId]?.balance ?? 0) < 0;
  const upfront = Math.max(o.upfront, cashPriority ? 80 : strategy.stance === 'protective' ? 70 : 60);
  const months = upfront === 100 ? 0 : Math.min(o.months > 0 ? o.months : 12, cashPriority ? 6 : 12);
  const target = ask * Math.max(strategy.acceptance, strategy.stance === 'open' ? 0.95 : 1.02);
  const conditional = (o.appearanceFee + o.goalBonus) * 0.35 + o.sellOn / 100 * p.value * 0.5;
  const swap = swapValue(s, o.swapPlayerId, p.clubId);
  const fee = Math.ceil(Math.max(o.fee, (target - conditional - swap) / (0.85 + 0.15 * upfront / 100), 0) / 100000) * 100000;
  return { fee, upfront, months, appearanceFee: o.appearanceFee, goalBonus: o.goalBonus, sellOn: o.sellOn, swapPlayerId: o.swapPlayerId };
}

/** Improved credible bids restore some patience; repeated low bids exhaust it. */
export function negotiationPatience(neg: { attempts: number; bestFeeRatio?: number }, ratio: number, rejection: number) {
  const best = neg.bestFeeRatio;
  const improved = best !== undefined && ratio >= rejection && ratio >= best + 0.05;
  neg.attempts = improved ? Math.max(0, neg.attempts - 1) : neg.attempts + 1;
  neg.bestFeeRatio = Math.max(best ?? 0, ratio);
  return improved;
}

/** Evaluates and, if both club and player agree, completes the transfer. */
export function makeOffer(s: GameState, playerId: string, o: OfferTerms): OfferOutcome {
  const p = s.players[playerId];
  if (!p || p.clubId === s.userClubId) return { status: 'rejected', message: 'This player is already at your club.' };
  if (isHuman(s, p.clubId)) return { status: 'rejected', message: 'He plays for the other manager: make your offer to them from his profile.' };
  if (!windowOpen(s)) return { status: 'rejected', message: windowLabel(s) };
  { const b = signingBlocked(s, p.age); if (b) return { status: 'rejected', message: b }; }
  if (p.loan) return { status: 'rejected', message: `${pName(p)} is on loan at ${clubName(s, p.clubId)} from ${clubName(s, p.loan.from)}. Try again when he returns.` };
  const neg = (s.negotiations[playerId] ??= { attempts: 0 });
  if (neg.blockedUntilWindow) return { status: 'rejected', message: `${clubName(s, p.clubId)} have ended talks until the next window.` };
  if (p.preContract) return save(neg, { status: 'rejected', message: `${pName(p)} has already agreed to join ${clubName(s, p.preContract)} in the summer.` });
  const blocked = offerBlocked(s, p, o);
  if (blocked) return save(neg, { status: 'rejected', message: blocked });

  // 1. selling club (a release clause paid in full, up front, can't be refused)
  const clauseMet = !!p.releaseClause && o.fee >= p.releaseClause && o.upfront >= 100;
  if (!isFree(p) && !clauseMet) {
    const strategy = sellerStrategy(s, p);
    const ask = askingPrice(s, p);
    const eff = effectiveFee(o, p.value) + swapValue(s, o.swapPlayerId, p.clubId);
    if (eff < ask * strategy.acceptance) {
      const improved = negotiationPatience(neg, eff / Math.max(1, ask), strategy.rejection);
      if (neg.attempts >= strategy.patience) { neg.blockedUntilWindow = true; return save(neg, { status: 'rejected', message: `${clubName(s, p.clubId)} are tired of the low offers and end talks until the next window.` }); }
      if (eff < ask * strategy.rejection) return save(neg, { status: 'rejected', message: `${clubName(s, p.clubId)} say the offer is nowhere near their valuation.` });
      const counterTerms = sellerCounteroffer(s, p, o, ask, strategy);
      return save(neg, { status: 'counter', counter: counterTerms.fee, counterTerms, message: improved ? `${clubName(s, p.clubId)} appreciate the improved offer and are willing to keep negotiating.` : strategy.stance === 'protective' ? `${clubName(s, p.clubId)} lack a suitable replacement and demand a premium.` : counterTerms.upfront > o.upfront ? `${clubName(s, p.clubId)} want more of the fee up front.` : `${clubName(s, p.clubId)} want a higher fee.` });
    }
  }
  // 2. the player
  const priority = transferPriority(s, p);
  const reputationChange = s.clubs[s.userClubId].reputation - (s.clubs[p.clubId]?.reputation ?? s.clubs[s.userClubId].reputation);
  const rivalry = derbyName(s, p.clubId, s.userClubId);
  const want = wageDemand(s, p) * preferenceWageFactor(priority, reputationChange, SQUAD_ROLES.indexOf(o.role) - SQUAD_ROLES.indexOf(expectedRole(s, p))) * (rivalry ? 1.25 : 1) * loyaltyWageFactor(s, p, s.userClubId);
  // an agent paid what he asks talks his client into a little less
  const agentPaid = o.agentFee >= agentDemand(p, o.fee, s);
  const effWage = (o.wage + o.signingBonus / (52 * o.years)) * (agentPaid ? 1.1 : 1);
  const suggestedWage = counterWage(want, o, agentPaid);
  const expected = expectedRole(s, p);
  const roleGap = SQUAD_ROLES.indexOf(o.role) - SQUAD_ROLES.indexOf(expected);
  if (o.contractType === 'youth' && p.age > 19) return save(neg, { status: 'rejected', message: `${pName(p)} is ${p.age}: youth contracts are only for players aged 19 or under.` });
  if (p.age >= 32 && o.years > 2) return save(neg, { status: 'rejected', message: `${pName(p)} only wants a contract of up to 2 years at this age.` });
  if (roleGap >= 2 && o.role !== 'Hot prospect' && o.role !== 'Youngster') return save(neg, { status: 'rejected', message: `${pName(p)} expects to be a ${expected.toLowerCase()} and won't accept a smaller role.` });
  if (rivalry && effWage < want * 0.95) return save(neg, { status: 'rejected', message: `${pName(p)} is reluctant to join a rival club (${rivalry}) and wants a significantly better contract. Offer at least ${suggestedWage.toLocaleString('en-US')} per week with the current bonuses and agent fee.` });
  if (effWage < want * 0.95) return save(neg, { status: 'rejected', message: `${pName(p)} turns down the contract. His agent wants at least ${suggestedWage.toLocaleString('en-US')} per week with the current bonuses and agent fee.` });

  // a bidding war: other clubs match your bid for a sought-after player (contests.ts)
  const war = s.contests?.[playerId];
  if (war) {
    raiseInContest(s, war, o);
    return save(neg, { status: 'counter', counter: Math.max(...war.rivals.map((r) => r.fee)), message: `Bidding war: your offer is in. ${pName(p)} decides on ${war.until}.` });
  }
  const started = !isFree(p) ? maybeContest(s, p, o, askingPrice(s, p)) : undefined;
  if (started) return save(neg, { status: 'counter', counter: Math.max(...started.rivals.map((r) => r.fee)), message: `Bidding war: ${started.rivals.map((r) => clubName(s, r.clubId)).join(' and ')} have also bid. Improve your offer by ${started.until}, or wait for his decision.` })
  completeTransfer(s, p, o);
  return save(neg, { status: 'accepted', message: `${pName(p)} has signed until June ${s.year + o.years}.`, done: true });
}

function save(neg: { lastResponse?: OfferResponse }, r: OfferOutcome): OfferOutcome {
  neg.lastResponse = { status: r.status, message: r.message, counter: r.counter, counterTerms: r.counterTerms };
  return r;
}

function freeNumber(s: GameState, clubId: string) {
  const used = new Set(Object.values(s.players).filter((p) => p.clubId === clubId).map((p) => p.number));
  for (let n = 2; n < 99; n++) if (!used.has(n)) return n;
  return 99;
}

export function completeTransfer(s: GameState, p: Player, o: OfferTerms) {
  { // his agent: a deal done, and was the fee paid?
    const want = agentDemand(p, o.fee, s), ag = agentOf(s, p).id;
    adjustRelationship(s, ag, 6 + (o.agentFee >= want ? 3 : want > 0 && o.agentFee < want * 0.5 ? -5 : 0));
  }
  const club = s.clubs[s.userClubId];
  const from = p.clubId;
  const upfront = Math.round((o.fee * o.upfront) / 100);
  const sellingClub = s.clubs[from];
  const reinvestment = s.experimentalIndependentRollover && sellingClub && !isHuman(s, from)
    ? (inAdministration(sellingClub) ? 0 : aiOwnerPolicy(sellingClub).saleReinvestment) : 0.5;
  afterTransfer(s, o.fee, false);
  fansOnTransfer(s, p, true);
  dealExperience(s);
  if (from !== FREE_AGENT) settleSale(s, p.id, from, o.fee);
  recordTransfer(s, p.name, s.clubs[p.clubId]?.name ?? 'Free agent', s.clubs[s.userClubId].name, o.fee, seasonLabel(s.year), { playerId: p.id, fromId: p.clubId, toId: s.userClubId });
  club.transferBudget -= upfront + o.signingBonus + o.agentFee;
  club.balance -= upfront + o.signingBonus + o.agentFee;
  if (s.ledger) s.ledger.expenses.transfers += upfront + o.signingBonus + o.agentFee;
  const rest = o.fee - upfront;
  if (rest > 0) s.installments.push({ clubId: s.userClubId, perMatchday: Math.ceil(rest / Math.max(1, Math.round(o.months * 4.3))), remaining: rest, ...(s.experimentalIndependentRollover ? { nextDueOn: weeklyDue(undefined,dateOf(s))?.nextDueOn } : {}), ...(from !== FREE_AGENT && s.clubs[from] ? { toClubId: from, budgetShare: reinvestment } : {}) });
  if (from !== FREE_AGENT && s.clubs[from]) { s.clubs[from].balance += upfront; s.clubs[from].transferBudget += Math.round(upfront * reinvestment); }
  if (from !== FREE_AGENT && s.clubs[from]) {
    if (o.sellOn > 0) addClause(s, { kind: 'sellOn', playerId: p.id, holderId: from, pct: o.sellOn });
    if (o.appearanceFee > 0 || o.goalBonus > 0) addClause(s, { kind: 'addOn', playerId: p.id, payerId: s.userClubId, payeeId: from, appFee: o.appearanceFee, goalBonus: o.goalBonus, until: s.year + 3 });
    const sw = o.swapPlayerId ? s.players[o.swapPlayerId] : undefined;
    if (sw && sw.clubId === s.userClubId) {
      Object.assign(sw, { clubId: from, captain: false, joined: s.year, squad: 'First team', morale: 'ok', number: freeNumber(s, from) });
      delete sw.injury;
      noteJoined(s, sw, club.id);
      s.lineup = s.lineup.filter((id) => id !== sw.id);
      s.transferListed = s.transferListed.filter((id) => id !== sw.id);
      recordTransfer(s, sw.name, club.name, s.clubs[from].name, 0, seasonLabel(s.year), { playerId: sw.id, fromId: club.id, toId: from });
    }
  }
  const youth = o.contractType === 'youth';
  Object.assign(p, {
    clubId: s.userClubId, wage: o.wage, contractEnd: newContractEnd(s, s.userClubId, o.years),
    contractType: youth ? 'youth' : 'full-time', squad: youth ? (p.age >= 18 ? 'U21' : 'U18') : 'First team',
    number: freeNumber(s, s.userClubId), captain: false, releaseClause: o.releaseClause || undefined, joined: s.year,
    morale: 'high', injuredFor: p.injuredFor, suspendedFor: 0,
  } satisfies Partial<Player>);
  noteJoined(s, p, from);
  if (s.experimentalIndependentRollover && s.transferListedAI) s.transferListedAI = s.transferListedAI.filter(id => id !== p.id);
  s.scouting = s.scouting.filter((id) => id !== p.id);
  s.shortlist = s.shortlist.filter((id) => id !== p.id);
  delete s.knowledge[p.id];if(s.scoutingIntel)delete s.scoutingIntel[p.id];
  const fee = o.fee ? `${Math.round(o.fee / 1e5) / 10}M` : 'a free transfer';
  inbox(s, { category: 'transfers', from: 'Director of football', subject: `${pName(p)} signs for ${club.name}`, body: [`${pName(p)} (${p.pos}, ${p.age}) joins from ${clubName(s, from)} for ${fee}.`, `Contract until June ${p.contractEnd + 1}, ${Math.round(o.wage / 1000)}k a week, as a ${o.role.toLowerCase()}.`], playerId: p.id });
}

/* ---------- selling ---------- */
export function toggleTransferList(s: GameState, playerId: string) {
  s.transferListed = s.transferListed.includes(playerId) ? s.transferListed.filter((id) => id !== playerId) : [...s.transferListed, playerId];
}

/** Called once per matchday while a window is open: AI clubs may bid for the user's players. */
export function aiBids(s: GameState, seed: number) {
  if (!windowOpen(s)) {
    for (const b of s.bids) if (b.status === 'open') b.status = 'expired';
    // rumours about your players go quiet once their window has been and gone
    const ws = windowsFor(s.clubs[s.userClubId]?.country, s.year), d = dateOf(s);
    const closed = (name: 'Summer' | 'January') => { const w = ws.find((x) => x.name === (name === 'January' ? 'Winter' : 'Summer')); return !!w && d > w.to; };
    if (s.rumours) s.rumours = s.rumours.filter((r) => r.fromId !== s.userClubId || !(r.window === 'January' ? closed('January') : closed('Summer') && d < (ws.find((x) => x.name === 'Winter')?.from ?? '')));
    return;
  }
  const rng = createRng(seed);
  // a rumoured interest in one of your players becomes a bid
  for (const r of (s.rumours ?? []).filter((x) => x.fromId === s.userClubId)) {
    const p = s.players[r.playerId], c = s.clubs[r.toId];
    if (!p || !c || p.clubId !== s.userClubId || derbyName(s, p.clubId, c.id)) { s.rumours = s.rumours!.filter((x) => x !== r); continue; }
    if (!rng.chance(0.3 + r.heat * 0.15) || s.bids.some((b) => b.playerId === p.id && b.status === 'open')) continue;
    const fee = Math.round((marketFee(s, p) * (0.95 + rng.next() * 0.3)) / 100000) * 100000;
    if (isHuman(s, c.id) || fee <= 0 || fee > spendable(s, c.id)) continue;
    const bid = newBid(s, p, c.id, fee);
    s.rumours = s.rumours!.filter((x) => x !== r);
    inbox(s, { category: 'transfers', from: c.name, role: 'Sporting director', subject: `Bid for ${pName(p)}: ${Math.round(fee / 1e5) / 10}M`, body: [`The rumours were true: ${c.name} offer ${Math.round(fee / 1e5) / 10}M for ${pName(p)}. His value is about ${Math.round(p.value / 1e5) / 10}M.`, ...bidLines(bid), 'The offer stands until the transfer window closes.'], bidId: bid.id, playerId: p.id });
  }
  triggerClauses(s, rng);
  if (openWindow(s, s.clubs[s.userClubId]?.country)?.name === 'Winter') preContracts(s, rng);
  const mine = userSquad(s).filter((p) => p.squad === 'First team' && !p.loan && !s.bids.some((b) => b.playerId === p.id && b.status === 'open'));
  for (const p of mine) {
    const listed = s.transferListed.includes(p.id);
    if (!rng.chance(listed ? 0.45 : 0.03)) continue;
    const buyers = Object.values(s.clubs).filter((c) => !isHuman(s, c.id) && !derbyName(s, p.clubId, c.id) && c.transferBudget >= p.value * 0.8 && Math.abs(c.reputation - s.clubs[s.userClubId].reputation) <= 18);
    if (!buyers.length) continue;
    const c = rng.pick(buyers);
    const fee = Math.round((p.value * (listed ? rng.next() * 0.3 + 0.75 : rng.next() * 0.35 + 1.0)) / 100000) * 100000;
    if (fee <= 0 || fee > spendable(s, c.id)) continue;
    const bid = newBid(s, p, c.id, fee);
    inbox(s, { category: 'transfers', from: c.name, role: 'Sporting director', subject: `Bid for ${pName(p)}: ${Math.round(fee / 1e5) / 10}M`, body: [`${c.name} offer ${Math.round(fee / 1e5) / 10}M for ${pName(p)}. His value is about ${Math.round(p.value / 1e5) / 10}M.`, ...bidLines(bid), 'The offer stands until the transfer window closes.'], bidId: bid.id, playerId: p.id });
    // now and then a second club joins in for the same player (accepting one turns down the other)
    { const r2 = createRng((s.seed ^ hashText(p.id + dateOf(s))) >>> 0); const rest = buyers.filter((x) => x.id !== c.id);
      if (rest.length && p.value >= 5_000_000 && r2.chance(0.3)) { const c2 = rest[r2.int(0, rest.length - 1)]; const fee2 = Math.round((fee * (0.95 + r2.next() * 0.15)) / 100000) * 100000; if (fee2 <= 0 || fee2 > spendable(s, c2.id)) continue; const b2 = newBid(s, p, c2.id, fee2);
        inbox(s, { category: 'transfers', from: c2.name, role: 'Sporting director', subject: `Bid for ${pName(p)}: ${Math.round(fee2 / 1e5) / 10}M`, body: [`${c2.name} offer ${Math.round(fee2 / 1e5) / 10}M for ${pName(p)}, competing with ${c.name}. His value is about ${Math.round(p.value / 1e5) / 10}M.`, ...bidLines(b2), 'Accepting one bid turns down the other.'], bidId: b2.id, playerId: p.id }); } }
  }
  // an agent you get on with offers you a client now and then
  if (rng.chance(0.12)) {
    const o = agentOffer(s, rng);
    if (o) inbox(s, { category: 'transfers', from: o.agency.name, role: 'Agent', subject: `${o.agency.name} offer you ${o.player.name}`, playerId: o.player.id,
      body: [`We represent ${o.player.name} (${o.player.pos}, ${o.player.age}) at ${clubName(s, o.player.clubId)}. We think he'd suit you, and his club would listen to offers.`, 'Make an offer from his profile while the window is open. A good relationship with us makes talks easier.'] });
  }
}

export function newBid(s: GameState, p: Player, clubId: string, fee: number): Bid {
  const id = `b${s.nextId++}`;
  const terms = bidTerms(s, id, p, fee);
  const bid: Bid = { id, playerId: p.id, fromClubId: clubId, fee, status: 'open', ...(terms.upfront < 100 ? { upfront: terms.upfront } : {}), ...(terms.sellOn ? { sellOn: terms.sellOn } : {}), ...(terms.buyBack ? { buyBack: terms.buyBack } : {}) };
  s.bids.push(bid);
  if (s.experimentalIndependentRollover && !derbyName(s,p.clubId,clubId) && noticeTransferInterest(s,p,bid)) {
    inbox(s, { category:'transfers', from:pName(p), playerId:p.id, subject:'Player interested in a move',
      body:[`${pName(p)} is interested in the offer from ${clubName(s,clubId)}.`, 'Rejecting the offer may disappoint the player.'] });
  }
  return bid;
}
const m1 = (v: number) => `${Math.round(v / 1e5) / 10}M`;
/** The terms of a bid in words (empty when it's all cash now with no clauses). */
export function bidLines(b: Bid): string[] {
  const out: string[] = [];
  if (b.upfront && b.upfront < 100) out.push(`Paid ${b.upfront}% now (${m1((b.fee * b.upfront) / 100)}), the rest over the next year.`);
  if (b.sellOn) out.push(`Includes a ${b.sellOn}% sell-on clause for us: we get ${b.sellOn}% of any future sale.`);
  if (b.buyBack) out.push(`Includes a buy-back clause: we can re-sign him for ${m1(b.buyBack)} during the next two seasons.`);
  return out;
}

/** What one of your players is worth to a selling club as part of a swap (0 if he can't go). */
export function swapValue(s: GameState, playerId: string | undefined, toClubId: string) {
  const sp = playerId ? s.players[playerId] : undefined;
  if (!sp || sp.clubId !== s.userClubId || sp.loan || sp.injuredFor > 0) return 0;
  const them = s.clubs[toClubId];
  // a player well below their level is worth little to them
  const fits = them ? Math.min(1, Math.max(0.3, 1 - (them.reputation * 1.6 - sp.ability) / 60)) : 1;
  return Math.round(sp.value * 0.8 * fits);
}

/** Use a buy-back clause: he returns at the agreed fee (paid now), on his current wage plus 10%. */
export function activateBuyBack(s: GameState, playerId: string): string | null {
  const c = buyBackFor(s, playerId);
  const p = s.players[playerId];
  if (!c || !p) return 'There is no buy-back clause you can use for him.';
  { const b = signingBlocked(s, p.age); if (b) return b; }
  if (!windowOpen(s)) return windowLabel(s);
  const club = s.clubs[s.userClubId];
  if (c.fee > club.transferBudget) return 'The buy-back fee is more than your transfer budget.';
  completeTransfer(s, p, { fee: c.fee, upfront: 100, months: 0, appearanceFee: 0, goalBonus: 0, sellOn: 0, wage: Math.round(p.wage * 1.1), years: 3, signingBonus: 0, releaseClause: 0, agentFee: 0, role: expectedRole(s, p), contractType: 'full-time' });
  return null;
}

export function respondToBid(s: GameState, bidId: string, accept: boolean) {
  const b = s.bids.find((x) => x.id === bidId);
  if (!b || b.status !== 'open') return;
  const p = s.players[b.playerId];
  if (!accept || !p || p.clubId !== s.userClubId) {
    const disappointed = !accept && !!p && rejectTransferInterest(s,p,b);
    b.status = 'rejected';
    if (disappointed && p) inbox(s, { category:'transfers', from:pName(p), playerId:p.id, subject:'Player disappointed by rejected offer',
      body:['The player is disappointed that the offer was rejected. Manager trust has fallen slightly.'] });
    return;
  }
  const buyer = s.clubs[b.fromClubId], club = s.clubs[s.userClubId];
  if (buyer && !isHuman(s, buyer.id) && derbyName(s, p.clubId, buyer.id)) {
    b.status = 'expired';
    inbox(s, { category: 'transfers', from: 'Director of football', subject: 'Transfer offer withdrawn', body: ['The player is unwilling to join a rival club.'] });
    return;
  }
  if (!buyer || inAdministration(buyer) || (!isHuman(s, buyer.id) && b.fee > spendable(s, buyer.id))) {
    b.status = 'expired';
    inbox(s, { category: 'transfers', from: 'Director of football', subject: 'Transfer offer withdrawn', body: ['The buying club can no longer afford the agreed fee.'] });
    return;
  }
  b.status = 'accepted';
  for (const x of s.bids) if (x !== b && x.playerId === b.playerId && x.status === 'open') x.status = 'rejected'; // the other clubs' bids for him lapse
  { const a = agentOf(s, p); adjustRelationship(s, a.id, a.style === 'mover' ? 4 : a.style === 'loyal' ? -6 : 1); } // selling his client
  fansOnTransfer(s, p, false);
  afterTransfer(s, b.fee, true);
  recordTransfer(s, p.name, club.name, buyer.name, b.fee, seasonLabel(s.year), { playerId: p.id, fromId: club.id, toId: buyer.id });
  settleSale(s, p.id, club.id, b.fee);
  const now = Math.round((b.fee * (b.upfront ?? 100)) / 100), later = b.fee - now;
  buyer.transferBudget -= b.fee; buyer.balance -= now;
  club.balance += now; club.transferBudget += Math.round(now * 0.6);
  if (s.ledger) s.ledger.income.sales += now;
  if (later > 0) s.installments.push({ clubId: buyer.id, toClubId: club.id, perMatchday: Math.ceil(later / 52), remaining: later, budgetShare: 0.6, ...(s.experimentalIndependentRollover ? { nextDueOn: weeklyDue(undefined,dateOf(s))?.nextDueOn } : {}) });
  if (b.sellOn) addClause(s, { kind: 'sellOn', playerId: p.id, holderId: club.id, pct: b.sellOn });
  if (b.buyBack) addClause(s, { kind: 'buyBack', playerId: p.id, holderId: club.id, fee: b.buyBack, until: s.year + 2 });
  p.clubId = buyer.id; noteJoined(s, p, club.id); p.number = freeNumber(s, buyer.id); p.captain = false; p.joined = s.year;
  s.lineup = s.lineup.filter((id) => id !== p.id);
  s.transferListed = s.transferListed.filter((id) => id !== p.id);
  for (const o of s.bids) if (o.playerId === p.id && o.status === 'open') o.status = 'expired';
  inbox(s, { category: 'transfers', from: 'Director of football', subject: `${pName(p)} sold to ${buyer.name}`, body: [`${pName(p)} has joined ${buyer.name} for ${Math.round(b.fee / 1e5) / 10}M. 60% of the fee goes into your transfer budget.`] });
}

/* ---------- contracts ---------- */
/** Renewal for one of the user's players. Returns null on success or the reason for refusal. */
export function renewContract(s: GameState, playerId: string, wage: number, years: number): string | null {
  const p = s.players[playerId];
  if (!p || p.clubId !== s.userClubId) return 'Not your player.';
  if (p.age >= 32 && years > 2) return `${pName(p)} only wants up to 2 years at this age.`;
  if (p.preContract) return `${pName(p)} has signed a pre-contract with ${clubName(s, p.preContract)} and is leaving in the summer.`;
  if (wantsOut(s, p)) return `${pName(p)} won't sign. He wants to see out his contract and move on${p.morale === 'low' ? ': he is unhappy here' : ' to a bigger club'}.`;
  const want = wageDemand(s, p, true);
  const club = s.clubs[s.userClubId];
  if (wage - p.wage > club.wageBudget - wageBill(s)) return 'The board refuses: the raise would take you over the wage budget.';
  if (wage < want * 0.95) return `${pName(p)} turns it down. He wants about ${Math.round(want / 1000)}k a week.`;
  p.wage = wage; p.contractEnd = newContractEnd(s, p.clubId, years);
  settleContractRequest(s,p,dateOf(s));
  if (p.contractType === 'youth' && p.squad === 'First team') p.contractType = 'full-time';
  if (p.morale === 'low') p.morale = 'ok';
  inbox(s, { category: 'transfers', from: 'Director of football', subject: `${pName(p)} signs a new contract`, body: [`${pName(p)} has agreed a new deal until June ${p.contractEnd + 1} at ${Math.round(wage / 1000)}k a week.`] });
  adjustRelationship(s, agentOf(s, p).id, 2);
  return null;
}

/**
 * Season end, before the year rolls over: contracts ending this summer run out.
 * AI clubs keep useful players; everyone else (and the user's unrenewed players) become free agents.
 * Youth contracts are extended automatically (youth players leave at 22 instead).
 */
export function expireContracts(s: GameState, country?: string) {
  for (const p of Object.values(s.players)) {
    if (p.clubId === FREE_AGENT) continue;
    const club = s.clubs[p.clubId];
    const record = club?.league ? s.independentDomesticSeasons?.[club.league] : undefined;
    // Scoped processing only touches completed independent domestic seasons.
    // Loans and pre-contracts need their own cross-country settlement step.
    if (country !== undefined && (club?.country !== country || !record || record.finalizedYear !== record.year || p.loan)) continue;
    if (country === undefined && record) continue;
    const year = country === undefined ? s.year : record!.year;
    if (p.contractEnd > year) continue;
    if (country !== undefined && p.preContract) {
      const wasUser = p.clubId === s.userClubId;
      if (!honourPreContract(s, p)) continue;
      if (wasUser) {
        s.lineup = s.lineup.filter(id => id !== p.id);
        inbox(s, { category: 'transfers', from: 'Director of football', subject: `${pName(p)} joins ${clubName(s, p.clubId)}`, body: ['His contract has ended and his pre-contract has been completed.'], playerId: p.id });
      }
      continue;
    }
    if (p.contractType === 'youth' && p.squad !== 'First team') { p.contractEnd = year + 1; continue; }
    if (p.clubId !== s.userClubId) {
      const r = rankAt(s, p, p.clubId);
      const years = country !== undefined && s.experimentalIndependentRollover && p.squad === 'First team' && wantsOut(s, p) ? 0 : aiRenewalYears(s, p, r);
      if (years) { p.contractEnd = year + years; continue; }
    } else if (honourPreContract(s, p)) {
      inbox(s, { category: 'transfers', from: 'Director of football', subject: `${pName(p)} joins ${clubName(s, p.clubId)}`, body: [`${pName(p)}'s contract has run out and he has joined ${clubName(s, p.clubId)} on the pre-contract he signed.`] });
      s.lineup = s.lineup.filter((id) => id !== p.id);
      continue;
    } else {
      inbox(s, { category: 'transfers', from: 'Director of football', subject: `${pName(p)} leaves on a free transfer`, body: [`${pName(p)}'s contract has run out and he has left the club.`] });
      s.lineup = s.lineup.filter((id) => id !== p.id);
    }
    p.clubId = FREE_AGENT; noteJoined(s, p); p.captain = false; p.squad = 'First team'; p.contractType = 'full-time';
  }
}

/** Installments for earlier signings, paid every matchday. */
export function payInstallments(s: GameState, date?: string) {
  for (const i of s.installments) {
    if (date !== undefined) {
      const schedule = weeklyDue(i.nextDueOn,date);
      if (!schedule) continue;
      i.nextDueOn = schedule.nextDueOn;
      if (!schedule.due) continue;
    }
    const pay = Math.min(i.perMatchday, i.remaining);
    i.remaining -= pay;
    if (s.clubs[i.clubId]) s.clubs[i.clubId].balance -= pay;
    const payerLedger = i.clubId === s.userClubId ? s.ledger : otherCtx(s, i.clubId)?.ledger;
    if (payerLedger) payerLedger.expenses.transfers += pay;
    if (i.toClubId && s.clubs[i.toClubId]) {
      s.clubs[i.toClubId].balance += pay;
      s.clubs[i.toClubId].transferBudget += Math.round(pay * (i.budgetShare ?? 0.6));
      const recipientLedger = i.toClubId === s.userClubId ? s.ledger : otherCtx(s, i.toClubId)?.ledger;
      if (recipientLedger) recipientLedger.income.sales += pay;
    }
  }
  s.installments = s.installments.filter((i) => i.remaining > 0);
}

export function scoutingTick(s: GameState) {
  for (const id of [...s.scouting]) {
    const p = s.players[id];
    if (!p) { stopScouting(s, id); continue; }
    const k = recordScoutingIntel(s,p,Math.min(100,knowledgeOf(s,p)+scoutPerMatchday(s)),'profile');
    if (k >= 100) {
      stopScouting(s, id);
      inbox(s, { category: 'scouting', from: 'Chief scout', subject: `Full report: ${pName(p)} (${p.age}, ${p.pos}, ${clubName(s, p.clubId)})`, body: [`We now know everything about ${pName(p)}. His attributes and potential are fully scouted.`, `Asking price: about ${Math.round(askingPrice(s, p) / 1e5) / 10}M.`], playerId: p.id });
    }
  }
}

export function inbox(s: GameState, m: { category: GameStateMsg['category']; from: string; role?: string; subject: string; body: string[]; bidId?: string; playerId?: string }) {
  const slot = s.calendar[Math.min(s.matchday, s.calendar.length) - 1];
  const date = new Date(slot.date + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  s.inbox.unshift({ ...m, id: `m${s.nextId++}`, date, unread: true });
  if (s.inbox.length > 80) s.inbox.length = 80;
}
type GameStateMsg = GameState['inbox'][number];

export const seasonOf = (s: GameState) => seasonLabel(s.year);

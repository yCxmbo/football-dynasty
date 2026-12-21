import { contractSeasonYear, newContractEnd } from './contract-years';
import { loyaltyWageFactor, moveAppeal } from './transfer-preferences';
import { derbyName } from './rivalries';
import { aiOwnerPolicy } from './owner-policy';
import { recoverIndependentAIClub } from './financial-recovery';
import { successfulAILoan } from './ai-loan-monitor';
import { endLoan } from './loans';
import { dateOf, openWindow } from './windows';
import { canContinueAILoan, recallAIUnderusedLoans, runAILoans } from './ai-loans';
import { wantsOut } from './contracts';
import { aiCanCommitWage, aiRenewalYears } from './ai-wages';
import { inAdministration } from './distress';
import { inheritedDebtWeekly } from './inherited-debt';
/* The transfer market between computer-run clubs: big clubs sign the best players from smaller ones, in the
   summer (at the season's turn) and in January. Rumours build before each window; many come true, and a
   rumour about one of your players brings a bid when the window opens. */
import { isHuman } from './humans';
import { noteJoined, squadOf, wageBillOf } from './index';
import { staffPerWeek, stadiumUpkeepPerWeek } from './finance';
import { upkeepPerWeek } from './facilities';
import { recordTransfer } from './records';
import { settleSale } from './deals';
import type { Rng } from './rng';
import { FREE_AGENT, type GameState, type Player } from './types';
import { wageFor, SQUAD_TEMPLATE } from './world';
import { POS_GROUP } from './ratings';
import { aiFormation, managerOf } from './managers';
import { identityFor } from './ai-identity';
import { internationalRecruitmentBonus, recruitmentMarkets } from './ai-international-recruitment';
import { canRegisterRecruit } from './registration';
import { transferBanned } from './rules';
import { recruitmentStyleBonus } from './ai-recruitment';
import { currentRetirementPlan } from './retirement-plans';
import { academySuccessors, successionNeeds } from './ai-succession';
import { squadStrategy, squadStrategyBonus, type SquadStrategy } from './ai-squad-strategy';
import { assessAISale, type SaleAssessment } from './ai-sale-policy';
import { slotsOf, fitFor, type Formation } from './match';

export interface Rumour { playerId: string; name: string; fromId: string; toId: string; window: 'Summer' | 'January'; /** 1 = talk, 3 = close to a deal. */ heat: number }

const firstTeam = (s: GameState, clubId: string) => squadOf(s, clubId).filter((p) => p.squad === 'First team');

/** A club's level: the average of its best eleven, and the bar a signing must clear (its ninth-best player). */
function level(s: GameState, clubId: string) {
  const ft = firstTeam(s, clubId).map((p) => p.ability).sort((a, b) => b - a).slice(0, 11);
  const avg = ft.length ? ft.reduce((a, b) => a + b, 0) / ft.length : 60;
  return { avg, bar: (ft[8] ?? ft[ft.length - 1] ?? 60) + 2 };
}

/** Derived AI sale posture; human-managed clubs keep their own decisions. */
export function aiSaleAssessment(s: GameState, p: Player, senior?: Player[]): SaleAssessment | undefined {
  if (!s.experimentalIndependentRollover || !s.clubs[p.clubId]?.league || isHuman(s, p.clubId)) return;
  return assessAISale(s, p, senior ?? firstTeam(s, p.clubId), !!s.transferListedAI?.includes(p.id));
}

/** What it takes to prise a player away: his value, more with a long contract, capped by a release clause. */
export function marketFee(s: GameState, p: Player, sale?: SaleAssessment) {
  const years = p.contractEnd - contractSeasonYear(s, p.loan?.from ?? p.clubId);
  let fee = p.value * (years <= 0 ? 0.6 : years === 1 ? 1.0 : 1.2);
  fee *= (sale ?? aiSaleAssessment(s, p))?.feeFactor ?? 1;
  if (p.releaseClause && p.releaseClause < fee) fee = p.releaseClause;
  return Math.round(fee / 100_000) * 100_000;
}

/** Players worth chasing: first-teamers at computer-run clubs (or yours, for rumours), best first. */
export function marketPool(s: GameState, includeUser = false) {
  return Object.values(s.players).filter((p) => p.squad === 'First team' && !p.loan && !p.preContract && p.age >= 18 && p.age <= (s.experimentalIndependentRollover && !isHuman(s, p.clubId) ? 33 : 30) && p.ability >= 90
    && s.clubs[p.clubId]?.league && (includeUser || !isHuman(s, p.clubId))).sort((a, b) => b.ability - a.ability);
}

/** Target depth follows the same positional groups as the starting squad template. */
const depthTargets = SQUAD_TEMPLATE.reduce<Record<string, number>>((out, pos) => {
  const group = POS_GROUP[pos];
  out[group] = (out[group] ?? 0) + 1;
  return out;
}, {});

/** Two players per starting slot; unused groups have no recruitment target.
 * Keep the generic template for release decisions, so a coaching change does not
 * immediately strip the squad of alternative formations.
 */
export function tacticalDepthTargets(formation: Formation) {
  const targets: Record<string, number> = Object.fromEntries(Object.keys(depthTargets).map(g => [g, 0]));
  for (const slot of slotsOf(formation)) targets[POS_GROUP[slot]] += 2;
  return targets;
}

export function tacticalRecruitmentBonus(p: Player, formation: Formation) {
  const slots = slotsOf(formation).filter(slot => POS_GROUP[slot] === POS_GROUP[p.pos]);
  if (!slots.length) return -5;
  const fit = Math.max(...slots.map(slot => fitFor(p, slot)));
  return 5 * (fit - 0.8);
}

function recruitmentProfile(s: GameState, clubId: string, projectRetirements = false) {
  const squad = firstTeam(s, clubId);
  const groups = new Map<string, Player[]>();
  for (const p of squad) {
    if (projectRetirements && currentRetirementPlan(s, p)) continue;
    const group = POS_GROUP[p.pos];
    const list = groups.get(group) ?? [];
    list.push(p);
    groups.set(group, list);
  }
  for (const list of groups.values()) list.sort((a, b) => b.ability - a.ability);
  return groups;
}

function targetScore(p: Player, groups: Map<string, Player[]>, avg: number, targets: Record<string, number>, formation?: Formation) {
  const group = POS_GROUP[p.pos];
  const cover = groups.get(group) ?? [];
  const desired = targets[group] ?? 2;
  if (desired === 0) return -Infinity;
  const shortage = Math.max(0, desired - cover.length);
  const starter = cover[Math.max(0, Math.ceil(desired / 2) - 1)];
  const improvement = p.ability - (starter?.ability ?? avg - 12);
  const succession = p.age <= 23 && cover.some(q => q.age >= 30 && q.ability >= p.ability - 12) ? 5 : 0;
  const prospect = p.age <= 23 ? Math.min(5, Math.max(0, p.potential - p.ability) / 6) : 0;
  if (!shortage && improvement < 2 && !succession) return -Infinity;
  if (p.ability < avg - 15 || (!shortage && p.ability < (starter?.ability ?? avg) - 8)) return -Infinity;
  return improvement + shortage * 9 + succession + prospect + (formation ? tacticalRecruitmentBonus(p, formation) : 0);
}

/** Select credible improvements in areas of need, rather than the best overall rating. */
export function findTarget(s: GameState, rng: Rng, buyerId: string, pool: Player[], budget: number) {
  const buyer = s.clubs[buyerId];
  const lv = level(s, buyerId);
  const formation = isHuman(s, buyerId) ? undefined : aiFormation(s, buyerId);
  const groups = recruitmentProfile(s, buyerId, !!formation);
  const targets = formation ? tacticalDepthTargets(formation) : depthTargets;
  const identity = formation ? identityFor(managerOf(s, buyerId)?.id ?? buyerId) : 'balanced';
  const needs = formation ? successionNeeds(s, firstTeam(s, buyerId), targets) : [];
  const strategic = !!formation && !!s.experimentalIndependentRollover;
  const wageBill = strategic ? wageBillOf(s, buyerId) : 0;
  const strategyBudget = strategic ? Math.min(budget, spendable(s, buyerId)) : budget;
  const senior = strategic ? firstTeam(s, buyerId) : [];
  const strategy = strategic ? squadStrategy(buyer, senior, wageBill, strategyBudget) : 'balanced';
  const markets = strategic ? recruitmentMarkets(senior) : new Set<string>();
  const headroom = buyer.wageBudget - wageBill;
  const options: { p: Player; score: number }[] = [];
  const sellerSquads = new Map<string, Player[]>();
  for (const p of pool) {
    if (p.ability > lv.avg + 25 || p.ability < lv.avg - 15) continue;
    const seller = s.clubs[p.clubId];
    if (!seller || p.clubId === buyerId || seller.reputation > buyer.reputation - 3 || p.loan || p.preContract || p.squad !== 'First team') continue;
    let sale: SaleAssessment | undefined;
    if (s.experimentalIndependentRollover && !isHuman(s, p.clubId)) {
      let squad = sellerSquads.get(p.clubId);
      if (!squad) { squad = firstTeam(s, p.clubId); sellerSquads.set(p.clubId, squad); }
      sale = aiSaleAssessment(s, p, squad);
    }
    if (sale?.stance === 'blocked') continue;
    const fee = marketFee(s, p, sale);
    if (derbyName(s, p.clubId, buyerId) || fee > budget) continue;
    const wage = strategic ? marketWage(s, p, buyerId) : 0;
    // Do not shortlist unaffordable wages ahead of feasible alternatives.
    if (strategic && (inAdministration(buyer) || buyer.balance < 0 || !Number.isFinite(wage) || wage < 0 || wage > headroom)) continue;
    const score = targetScore(p, groups, lv.avg, targets, formation);
    const succession = needs.some(n => n.group === POS_GROUP[p.pos]) && p.age <= 27 ? 6 : 0;
    const strategyBonus = strategic ? squadStrategyBonus(strategy, p, lv.avg, fee, strategyBudget, wage, headroom) : 0;
    if (!Number.isFinite(score) || (strategic && !canRegisterRecruit(s, buyerId, p, wage, senior))) continue;
    const international = strategic ? internationalRecruitmentBonus(buyer, seller.country, p, markets) : 0;
    options.push({ p, score: score + succession + strategyBonus + international + (sale?.scoreBonus ?? 0) + recruitmentStyleBonus(identity, p) + moveAppeal(s, p, buyerId) });
  }
  options.sort((a, b) => b.score - a.score);
  // Retain some scouting variation, without letting a poor strategic fit
  // win simply because it happened to be the sixth-highest option.
  const shortlist = strategic ? options.slice(0, 6).filter(o => o.score >= options[0].score - 5) : options.slice(0, 6);
  return shortlist.length ? shortlist[rng.int(0, shortlist.length - 1)].p : undefined;
}

/** Release surplus depth first, never the only player in a position group. */
export function surplusPlayer(squad: Player[], incomingId: string, retiringIds: ReadonlySet<string> = new Set()) {
  const counts = new Map<string, number>();
  for (const p of squad) counts.set(POS_GROUP[p.pos], (counts.get(POS_GROUP[p.pos]) ?? 0) + 1);
  const future = new Map(counts);
  for (const p of squad) if (retiringIds.has(p.id)) future.set(POS_GROUP[p.pos], (future.get(POS_GROUP[p.pos]) ?? 0) - 1);
  return squad.filter(p => p.id !== incomingId && !p.loan && !retiringIds.has(p.id) && (future.get(POS_GROUP[p.pos]) ?? 0) > 1)
    .sort((a, b) => {
      const excess = (p: Player) => (future.get(POS_GROUP[p.pos]) ?? 0) - (depthTargets[POS_GROUP[p.pos]] ?? 2);
      return excess(b) - excess(a) || a.ability - b.ability;
    })[0];
}

function freeNumber(s: GameState, clubId: string) {
  const used = new Set(squadOf(s, clubId).map((p) => p.number));
  for (let n = 2; n < 99; n++) if (!used.has(n)) return n;
  return 99;
}

/** Completes a deal between two computer-run clubs. The buyer lets its weakest first-teamer go if the squad is full. */
export function marketWage(s: GameState, p: Player, buyerId: string) {
  return Math.ceil(Math.max(p.wage, wageFor(p.ability, s.clubs[buyerId].reputation)) * loyaltyWageFactor(s, p, buyerId));
}

export function completeDeal(s: GameState, p: Player, buyerId: string, fee: number, season: string, rumoured = false, distress = false) {
  const buyer = s.clubs[buyerId], seller = s.clubs[p.clubId];
  const agreedWage = distress ? Math.max(p.wage, wageFor(p.ability, buyer.reputation)) : marketWage(s, p, buyerId);
  seller.balance += fee; seller.transferBudget = inAdministration(seller) || distress ? 0 : seller.transferBudget + Math.round(fee * aiOwnerPolicy(seller).saleReinvestment);
  buyer.balance -= fee; buyer.transferBudget = Math.max(0, buyer.transferBudget - fee);
  recordTransfer(s, p.name, seller.name, buyer.name, fee, season, { playerId: p.id, fromId: seller.id, toId: buyer.id, rumoured, distress });
  settleSale(s, p.id, seller.id, fee);
  const independent = buyer.league && s.independentDomesticSeasons?.[buyer.league];
  Object.assign(p, { clubId: buyerId, number: freeNumber(s, buyerId), captain: false, joined: independent ? independent.year + (independent.finalizedYear === independent.year ? 1 : 0) : contractSeasonYear(s, buyerId), morale: 'high', contractEnd: independent ? newContractEnd(s, buyerId, 5) : Math.max(p.contractEnd, s.year + 4),
    wage: agreedWage });
  delete p.releaseClause;
  noteJoined(s, p, seller.id);
  const ft = firstTeam(s, buyerId);
  if (ft.length > 25) {
    const retiring = new Set(ft.filter(q => currentRetirementPlan(s, q)).map(q => q.id));
    const out = surplusPlayer(ft, p.id, retiring);
    if (out) { Object.assign(out, { clubId: FREE_AGENT, captain: false }); noteJoined(s, out); }
  }
  s.rumours = (s.rumours ?? []).filter((r) => r.playerId !== p.id);
  if (s.experimentalIndependentRollover && s.transferListedAI) s.transferListedAI = s.transferListedAI.filter(id => id !== p.id);
}

/** How much a computer-run club can spend: half of what it holds above a reserve that grows with its size. */
export const spendable = (s: GameState, clubId: string) => {
  const c = s.clubs[clubId];
  if (inAdministration(c)) return 0;
  const committed = s.installments.filter(i => i.clubId === clubId).reduce((sum, i) => sum + i.remaining, 0);
  const policy = aiOwnerPolicy(c);
  const reserve = Math.max(c.reputation * c.reputation * 5000, policy.reserveWeeks * (inheritedDebtWeekly(c) + wageBillOf(s, clubId) + staffPerWeek(c) + stadiumUpkeepPerWeek(c) + upkeepPerWeek(s, clubId)));
  const cashAllowance = Math.max(0, c.balance - committed - reserve) * policy.spendingShare;
  return Math.max(0, Math.min(c.transferBudget, cashAllowance));
};

/** Current simulated AI direction for club profiles. Recomputed, not saved. */
export function clubRecruitmentStrategy(s: GameState, clubId: string): SquadStrategy | undefined {
  const c = s.clubs[clubId];
  if (!s.experimentalIndependentRollover || !c?.league || isHuman(s, clubId)) return;
  return squadStrategy(c, firstTeam(s, clubId), wageBillOf(s, clubId), spendable(s, clubId));
}

/** Give affordable, ready academy players first refusal on an announced
 * vacancy before entering the transfer market. They remain under the normal
 * senior roster and wage limits; no forced promotion of human squads. */
export function promoteAcademySuccessors(s: GameState, clubId: string): Player[] {
  if (!s.experimentalIndependentRollover || isHuman(s, clubId) || !s.clubs[clubId]?.league) return [];
  const squad = squadOf(s, clubId);
  const needs = successionNeeds(s, squad, tacticalDepthTargets(aiFormation(s, clubId)));
  const average = level(s, clubId).avg;
  const promoted: Player[] = [];
  let size = squad.filter(p => p.squad === 'First team').length;
  for (const need of needs) {
    let vacancies = need.vacancies;
    for (const p of academySuccessors(squad, need, average)) {
      if (size >= 25 || vacancies <= 0) break;
      const wage = wageFor(p.ability, s.clubs[clubId].reputation);
      if (!aiCanCommitWage(s, clubId, wage, p.wage)) continue;
      p.squad = 'First team';
      p.contractType = 'full-time';
      p.wage = wage;
      p.contractEnd = contractSeasonYear(s, clubId) + 3;
      promoted.push(p);
      size++;
      vacancies--;
    }
  }
  return promoted;
}

/** Give expiring core players a decision before the secondary window closes.
 * Contract end itself is the receipt, so replaying a deadline cannot renew twice.
 * Leave listed players and unsettled loans/pre-contracts to their own pathways. */
export function renewAIExpiringContracts(s: GameState, clubId: string): Player[] {
  const club = s.clubs[clubId];
  const record = club?.league ? s.independentDomesticSeasons?.[club.league] : undefined;
  if (!s.experimentalIndependentRollover || !record || record.finalizedYear === record.year || isHuman(s, clubId)) return [];
  const squad = firstTeam(s, clubId);
  const renewed: Player[] = [];
  for (const p of squad) {
    if (p.contractEnd !== record.year || p.loan || p.preContract || currentRetirementPlan(s, p) ||
        s.transferListedAI?.includes(p.id) || wantsOut(s, p)) continue;
    const rank = 1 + squad.filter(q => q.ability > p.ability).length;
    const years = aiRenewalYears(s, p, rank);
    if (years < 2) continue; // short-term/distress decisions remain at natural expiry
    p.contractEnd = record.year + years;
    renewed.push(p);
  }
  return renewed;
}

/** Turn a proven development loan into a real permanent deal only during
 * the registration window. Use the normal market fee, net wage check and
 * settlement, including seller reinvestment and outstanding sell-on clauses. */
export function buySuccessfulAILoans(s: GameState, buyerIds: readonly string[], season: string): Player[] {
  if (!s.experimentalIndependentRollover || !s.independentDomesticSeasons) return [];
  const ids = new Set(buyerIds), today = dateOf(s);
  const bought: Player[] = [];
  for (const p of Object.values(s.players)) {
    const l = p.loan;
    if (!l || !ids.has(p.clubId) || p.age < 21 || p.age > 24 || p.potential - p.ability > 20 ||
        !successfulAILoan(p, today, true)) continue;
    const buyer = s.clubs[p.clubId];
    const record = buyer?.league ? s.independentDomesticSeasons[buyer.league] : undefined;
    const parent = s.clubs[l.from];
    const source = parent?.league ? s.independentDomesticSeasons[parent.league] : undefined;
    if (!record || !source || record.finalizedYear === record.year || source.finalizedYear === source.year ||
        !openWindow(s, buyer.country) || !canContinueAILoan(s, p, record.year)) continue;
    const owned: Player = { ...p, clubId: parent.id, squad: l.squad, loan: undefined };
    const stance = aiSaleAssessment(s, owned);
    if (stance?.stance === 'blocked' || stance?.stance === 'reluctant') continue;
    const fee = marketFee(s, owned, stance);
    const wage = marketWage(s, owned, buyer.id);
    if (!Number.isFinite(fee) || fee <= 0 || fee > spendable(s, buyer.id) ||
        !aiCanCommitWage(s, buyer.id, wage, p.wage) || !canRegisterRecruit(s, buyer.id, owned, wage)) continue;
    const adaptation = p.adaptation;
    endLoan(s, p);
    p.squad = 'First team'; p.contractType = 'full-time';
    completeDeal(s, p, buyer.id, fee, season);
    // The player never physically left the borrower when the loan became permanent.
    p.adaptation = adaptation;
    bought.push(p);
  }
  return bought;
}

/** Options for running part of a window's business (deadline day runs it an hour at a time). */
export interface MarketOpts { /** Only these clubs buy. */ buyer?: (clubId: string) => boolean; /** Leave the window's rumours for a later call. */ keepRumours?: boolean; /** January-sized business whatever the window (late summer deals). */ light?: boolean; /** With `light`: each club's chance of trying a deal (default 0.25). */ chance?: number }

/** A window's business, biggest clubs first, rumoured deals tried first (`country`: only that country's clubs buy,
    when its own window closes). Returns the deals done. */
export function runMarket(s: GameState, rng: Rng, window: 'Summer' | 'January', season: string, country?: string, opts: MarketOpts = {}) {
  const done: Player[] = [];
  const restricted = new Set<string>();
  const eligible = Object.values(s.clubs).filter((c) => !isHuman(s, c.id) && c.league && (!country || c.country === country) && (!opts.buyer || opts.buyer(c.id)));
  if (s.experimentalIndependentRollover) {
    recallAIUnderusedLoans(s, eligible.map(c => c.id));
    for (const c of eligible) {
      const recovery = recoverIndependentAIClub(s,c.id,season);
      if (recovery.restricted) restricted.add(c.id);
      done.push(...recovery.sold);
    }
    done.push(...buySuccessfulAILoans(s, eligible.filter(c=>!restricted.has(c.id)).map(c => c.id), season));
  }
  if (s.experimentalIndependentRollover && window === 'January') for (const c of eligible) renewAIExpiringContracts(s, c.id);
  const settled = new Set(done.map(p=>p.id));
  const pool = marketPool(s).filter(p=>!settled.has(p.id));
  const buyers = eligible.filter(c => c.reputation >= 45 && !restricted.has(c.id)).sort((a, b) => b.reputation - a.reputation);
  const light = window === 'January' || opts.light;
  const perClub = light ? 1 : 2;
  for (const c of buyers) {
    promoteAcademySuccessors(s, c.id);
    // Rumours may precede a window, but registration must respect the
    // destination's actual independent calendar, not the seller's.
    if (s.experimentalIndependentRollover && c.league && s.independentDomesticSeasons?.[c.league] &&
        (!openWindow(s, c.country) || transferBanned(s, c.id, dateOf(s)))) continue;
    if (light && !rng.chance(opts.chance ?? 0.25)) continue;
    for (let i = 0; i < perClub; i++) {
      const budget = spendable(s, c.id);
      if (budget <= 0) break;
      // a rumoured target first, if he's still there and affordable
      const r = (s.rumours ?? []).find((x) => x.toId === c.id && x.window === window && s.players[x.playerId]?.clubId === x.fromId && x.fromId !== s.userClubId);
      let p = r && rng.chance(0.45 + r.heat * 0.15) ? s.players[r.playerId] : undefined;
      if (p && (derbyName(s, p.clubId, c.id) || isHuman(s, p.clubId) || p.loan || p.preContract || p.squad !== 'First team' || marketFee(s, p) > budget)) p = undefined;
      if (p && s.experimentalIndependentRollover && (aiSaleAssessment(s, p)?.stance === 'blocked' || !aiCanCommitWage(s, c.id, marketWage(s, p, c.id)) || !canRegisterRecruit(s, c.id, p, marketWage(s, p, c.id)))) p = undefined;
      p ??= rng.chance(light ? 0.5 : 0.7) ? findTarget(s, rng, c.id, pool, budget) : undefined;
      if (!p) break;
      const fee = marketFee(s, p);
      if (!aiCanCommitWage(s, c.id, marketWage(s, p, c.id))) break;
      completeDeal(s, p, c.id, fee, season, !!r && r.playerId === p.id);
      const at = pool.indexOf(p);
      if (at >= 0) pool.splice(at, 1);
      done.push(p);
    }
  }
  // Give clubs that still lack a credible starter a temporary alternative.
  if (s.experimentalIndependentRollover) runAILoans(s, eligible.filter(c=>!restricted.has(c.id)).map(c => c.id));
  // rumours about your players stay: they turn into bids once the window is open (see aiBids)
  if (!opts.keepRumours) s.rumours = (s.rumours ?? []).filter((x) => x.window !== window || x.fromId === s.userClubId || (country && s.clubs[x.toId]?.country !== country));
  return done;
}

/** Talk before a window: about a dozen links between big clubs and players who'd suit them. Some involve your players. */
export function makeRumours(s: GameState, rng: Rng, window: 'Summer' | 'January') {
  const pool = marketPool(s, true);
  const big = Object.values(s.clubs).filter((c) => !isHuman(s, c.id) && c.league && c.reputation >= 62);
  const out: Rumour[] = [];
  for (let tries = 0; tries < 60 && out.length < 14; tries++) {
    const c = big[rng.int(0, big.length - 1)];
    const p = findTarget(s, rng, c.id, pool, spendable(s, c.id) * 1.3 + 5_000_000);
    if (!p || out.some((r) => r.playerId === p.id)) continue;
    out.push({ playerId: p.id, name: p.name, fromId: p.clubId, toId: c.id, window, heat: rng.int(1, 3) });
  }
  s.rumours = [...(s.rumours ?? []).filter((r) => r.window !== window), ...out];
  return out;
}

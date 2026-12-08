import { derbyName } from './rivalries';
import { inAdministration } from './distress';
/* Bidding wars. When you bid for a sought-after player (worth 5M or more) and both his club and he would say yes,
   other clubs may join in: a computer club that can afford him and is big enough to tempt him matches your bid.
   You have three days to improve your offer (each improvement may draw one raise from each rival, up to 15%, if
   their budget allows); then his club takes every bid that met its price and the player chooses between them, on:
     wages offered against his demand · the role he'd have · the club's size · continental football · his agent
   (a "mover" likes bigger clubs). You're told who won and why. Randomness comes from the seed, the player and the
   date, never the game's own sequence. */
import { pName } from './namesakes';
import { transferPriority, preferenceWeights, loyaltyWageFactor } from './transfer-preferences';
import { agentOf } from './agents';
import { formatDate } from './fixtures';
import { isHuman } from './humans';
import { squadOf } from './index';
import { completeDeal, marketWage } from './market';
import { POS_GROUP } from './ratings';
import { createRng } from './rng';
import { completeTransfer, offerBlocked, SQUAD_ROLES, wageBill, wageDemand, type OfferTerms, type SquadRole } from './transfers';
import { seasonLabel, type GameState, type Player } from './types';
import { wageFor } from './world';

export interface Rival { clubId: string; fee: number; wage: number; raised?: boolean; maxFee?: number }
export interface Contest { playerId: string; terms: OfferTerms; rivals: Rival[]; until: string; started: string }

const THRESHOLD = 5_000_000;
const hash = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const addDays = (iso: string, n: number) => new Date(Date.parse(iso + 'T12:00:00Z') + n * 86_400_000).toISOString().slice(0, 10);
const m1 = (n: number) => `${Math.round(n / 1e5) / 10}M`;
const todayOf = (s: GameState) => s.today ?? s.calendar[Math.min(s.matchday, s.calendar.length) - 1]?.date ?? '';
const inbox = (s: GameState, subject: string, body: string[], playerId?: string) => {
  s.inbox.unshift({ id: `m${s.nextId++}`, date: formatDate(todayOf(s)), unread: true, category: 'transfers', from: 'Director of football', role: 'Bidding war', subject, body, playerId });
  if (s.inbox.length > 80) s.inbox.length = 80;
};

export const contestFor = (s: GameState, playerId: string) => s.contests?.[playerId];

/** Rank the player would have in a club's first team (1 = best). */
const rankAt = (s: GameState, p: Player, clubId: string) => 1 + squadOf(s, clubId).filter((x) => x.squad === 'First team' && x.id !== p.id && x.ability > p.ability).length;
const roleAt = (rank: number): SquadRole => (rank <= 3 ? 'Star player' : rank <= 8 ? 'Important player' : rank <= 11 ? 'Regular starter' : rank <= 16 ? 'Squad player' : 'Fringe player');
const continental = (s: GameState, clubId: string) => Object.values(s.comps).some((c) => c.kind === 'continental' && (s.qualified[c.id] ?? []).includes(clubId));

/** Prefer clubs where the player improves positional depth, without excluding luxury signings. */
export function rivalRecruitmentNeed(s: GameState, p: Player, clubId: string) {
  const cover = squadOf(s, clubId).filter(q => q.id !== p.id && q.squad === 'First team' && POS_GROUP[q.pos] === POS_GROUP[p.pos]);
  const comparable = cover.filter(q => q.ability >= p.ability * 0.9).length;
  return comparable === 0 ? 3 : comparable === 1 ? 2 : 1;
}

export function rivalCanAfford(s: GameState, p: Player, r: Rival) {
  const c = s.clubs[r.clubId];
  return !!c?.league && !inAdministration(c) && c.id !== p.clubId && !isHuman(s, c.id) && !derbyName(s, p.clubId, c.id) &&
    r.fee <= c.transferBudget && r.fee <= (r.maxFee ?? Infinity) &&
    Math.max(marketWage(s, p, c.id), r.wage) <= c.wageBudget - wageBill(s, c.id);
}

/** Called when your offer would be accepted: maybe other clubs join in. Returns the contest started, if any. */
export function maybeContest(s: GameState, p: Player, o: OfferTerms, ask: number): Contest | undefined {
  if (p.value < THRESHOLD || !s.clubs[p.clubId]?.league) return undefined;
  const today = todayOf(s);
  const rng = createRng((s.seed ^ hash(p.id + today)) >>> 0);
  const chance = Math.min(0.6, 0.2 + p.value / 80_000_000);
  if (!rng.chance(chance)) return undefined;
  const us = s.clubs[s.userClubId], seller = s.clubs[p.clubId];
  const fee = Math.max(ask, o.fee);
  const able = Object.values(s.clubs).filter(c => c.league && c.id !== p.clubId && !isHuman(s, c.id) && c.transferBudget >= fee && c.reputation >= Math.max(seller.reputation - 10, us.reputation - 15))
    .map(c => ({ clubId: c.id, fee, wage: Math.max(marketWage(s, p, c.id), Math.round(wageFor(p.ability, c.reputation) * 1.1 / 500) * 500), maxFee: Math.min(c.transferBudget, Math.floor(fee * 1.15 / 100000) * 100000), need: rivalRecruitmentNeed(s, p, c.id) }))
    .filter(r => rivalCanAfford(s, p, r))
    .sort((a, b) => b.need - a.need || s.clubs[b.clubId].reputation - s.clubs[a.clubId].reputation).slice(0, 8);
  if (!able.length) return undefined;
  const n = p.value >= 40_000_000 && able.length > 1 && rng.chance(0.4) ? 2 : 1;
  const rivals: Rival[] = [];
  for (let i = 0; i < n; i++) {
    const r = able.splice(rng.int(0, able.length - 1), 1)[0];
    const bid = Math.min(r.maxFee, Math.max(fee, Math.round(fee * (1 + rng.next() * 0.06) / 100000) * 100000));
    rivals.push({ clubId: r.clubId, fee: bid, wage: r.wage, maxFee: r.maxFee });
  }
  const contest: Contest = { playerId: p.id, terms: o, rivals, until: addDays(today, 3), started: today };
  (s.contests ??= {})[p.id] = contest;
  inbox(s, `Bidding war for ${pName(p)}`, [
    ...rivals.map((r) => `${s.clubs[r.clubId].name} have also bid, about ${m1(r.fee)}.`),
    `You can improve your offer until ${formatDate(contest.until)}. Then ${seller.name} take the bids that meet their price and ${pName(p)} chooses.`], p.id);
  return contest;
}

/** You improved your offer during a contest: rivals may raise once each. */
export function raiseInContest(s: GameState, c: Contest, o: OfferTerms) {
  c.terms = o;
  const p = s.players[c.playerId];
  const rng = createRng((s.seed ^ hash(c.playerId + 'raise' + todayOf(s))) >>> 0);
  const lines: string[] = [];
  for (const r of c.rivals) {
    if (r.raised || o.fee <= r.fee) continue;
    if (!p) continue;
    const top = Math.min(r.maxFee ?? Math.floor(r.fee * 1.15 / 100000) * 100000, s.clubs[r.clubId].transferBudget);
    const next = Math.min(top, Math.round(o.fee * 1.03 / 100000) * 100000);
    if (next <= o.fee || !rivalCanAfford(s, p, { ...r, fee: next }) || !rng.chance(0.6)) continue;
    r.raised = true; r.fee = next;
    lines.push(`${s.clubs[r.clubId].name} raise their bid to about ${m1(r.fee)}.`);
  }
  inbox(s, `Your improved offer for ${p?.name}`, lines.length ? lines : ['The other clubs have not responded yet.'], c.playerId);
}

/** How attractive an offer is to the player. */
export function offerScore(s: GameState, p: Player, clubId: string, wage: number, role: SquadRole) {
  const want = wageDemand(s, p) * loyaltyWageFactor(s, p, clubId);
  const wageScore = Math.max(-1, Math.min(1, (wage - want) / Math.max(1, want))) * 30;
  const roleScore = (SQUAD_ROLES.length - SQUAD_ROLES.indexOf(role)) * 4;
  const club = s.clubs[clubId];
  const mover = agentOf(s, p).style === 'mover' ? 1.5 : 1;
  const weights = preferenceWeights(transferPriority(s, p), p.age);
  return wageScore * weights.wage + roleScore * weights.role + (club?.reputation ?? 50) * 0.5 * mover * weights.prestige + (continental(s, clubId) ? 6 * weights.continental : 0);
}

/** Each day: contests whose time is up are decided. */
export function settleContests(s: GameState) {
  const today = todayOf(s);
  for (const c of Object.values(s.contests ?? {})) {
    if (today < c.until) continue;
    delete s.contests![c.playerId];
    const p = s.players[c.playerId];
    if (!p || p.clubId === s.userClubId || p.loan || p.preContract || !s.clubs[p.clubId] || isHuman(s, p.clubId)) continue;
    const seller = s.clubs[p.clubId];
    const us = s.clubs[s.userClubId];
    // your offer must still be affordable; rivals must still afford theirs
    const blocked = offerBlocked(s, p, c.terms);
    const mineOk = !blocked;
    if (blocked) inbox(s, `Our offer for ${pName(p)} falls through`, [blocked], p.id);
    const options = [
      ...(mineOk ? [{ clubId: us.id, fee: c.terms.fee, score: offerScore(s, p, us.id, c.terms.wage, c.terms.role), you: true }] : []),
      ...c.rivals.filter((r) => rivalCanAfford(s, p, r)).map((r) => ({ clubId: r.clubId, fee: r.fee, score: offerScore(s, p, r.clubId, r.wage, roleAt(rankAt(s, p, r.clubId))), you: false })),
    ];
    if (!options.length) continue;
    const best = options.sort((a, b) => b.score - a.score)[0];
    if (best.you) {
      completeTransfer(s, p, c.terms);
      inbox(s, `${pName(p)} chooses ${us.name}`, [`${pName(p)} picked your offer over ${c.rivals.map((r) => s.clubs[r.clubId].name).join(' and ')}.`], p.id);
    } else {
      const them = s.clubs[best.clubId];
      const rival = c.rivals.find((r) => r.clubId === best.clubId)!;
      const why = them.reputation > us.reputation + 5 ? 'a bigger club' : rival.wage > c.terms.wage * 1.05 ? 'better wages' : SQUAD_ROLES.indexOf(roleAt(rankAt(s, p, them.id))) < SQUAD_ROLES.indexOf(c.terms.role) ? 'more football' : continental(s, them.id) && !continental(s, us.id) ? 'continental football' : 'a better overall offer';
      completeDeal(s, p, them.id, best.fee, seasonLabel(s.year));
      p.wage = Math.max(p.wage, rival.wage);
      inbox(s, `${pName(p)} chooses ${them.name}`, [`${pName(p)} has joined ${them.name} for about ${m1(best.fee)} from ${seller.name}. He chose them for ${why}.`], p.id);
    }
  }
}


/* Matchday at your ground: a ticket price for each home game (the season's price unless you set one, with a
   Premium price for big games), demand from how big the club is, how it's doing, the fans' mood, the opponent and
   derbies, and the crowd that results. A full, happy ground lifts the side a little. The crowd, capacity and
   gate are kept on the fixture. Computer-run clubs keep the simple attendance model. */
import { clamp } from './ratings';
import { leagueTableOf } from './competitions';
import { fanBase } from './facilities';
import { fansOf, TICKETS, type TicketPrice } from './fans';
import { ticketPrice } from './finance';
import { derbyName } from './rivalries';
import type { Fixture, GameState } from './types';

export type MatchPrice = TicketPrice | 'premium';
export interface PriceTier { id: MatchPrice; label: string; price: number; fill: number; mood: number; desc: string }
export const PREMIUM: PriceTier = { id: 'premium', label: 'Premium', price: 1.5, fill: -0.15, mood: -0.8, desc: 'Big-game prices: much more per ticket, but it only sells out when demand is far above capacity.' };
export const TIERS: PriceTier[] = [...TICKETS, PREMIUM];
export const tierOf = (p: MatchPrice) => TIERS.find((t) => t.id === p)!;

/** The price for one of your home games: the one you set for it, or the season's. */
export function priceFor(s: GameState, fixtureId: string): MatchPrice {
  return s.matchPricing?.[fixtureId] ?? fansOf(s).ticket;
}
export function setMatchPrice(s: GameState, fixtureId: string, p: MatchPrice) {
  const f = s.fixtures.find((x) => x.id === fixtureId);
  if (!f || f.homeId !== s.userClubId || f.result || f.neutral) return;
  s.matchPricing = { ...(s.matchPricing ?? {}) };
  if (p === fansOf(s).ticket) delete s.matchPricing[fixtureId]; else s.matchPricing[fixtureId] = p;
}

/** How many would like a ticket for a home game. */
export function demand(s: GameState, f: Fixture) {
  const c = s.clubs[f.homeId], opp = s.clubs[f.awayId];
  let pos = 0.5;
  if (c.league) { const t = leagueTableOf(s, c.league); const i = t.findIndex((r) => r.clubId === c.id); if (i >= 0 && t.length > 1) pos = 1 - i / (t.length - 1); }
  const base = fanBase(c) * clamp(0.55 + c.reputation / 250 + pos / 8, 0.45, 1);
  const mood = 1 + (fansOf(s).mood - 50) / 500;
  const oppSize = clamp(1 + ((opp?.reputation ?? c.reputation) - c.reputation) / 200, 0.85, 1.25);
  const derby = derbyName(s, f.homeId, f.awayId) ? 1.25 : 1;
  const cup = f.round === 'Final' || f.round === 'Semi-final' ? 1.2 : 1;
  return Math.round(base * mood * oppSize * derby * cup);
}

export interface Gate { crowd: number; capacity: number; income: number; demand: number; price: MatchPrice }
/** The crowd and gate for one of your home games at the given (or chosen) price. */
export function expectedGate(s: GameState, f: Fixture, price = priceFor(s, f.id)): Gate {
  const c = s.clubs[f.homeId], t = tierOf(price), want = demand(s, f);
  // premium prices only hold up when demand is well above the seats available
  const over = want / Math.max(1, c.capacity);
  const fill = price === 'premium' ? t.fill * clamp(1 - (over - 1) * 3, 0, 1) : t.fill;
  const crowd = Math.min(c.capacity, Math.round(want * (1 + fill)));
  return { crowd, capacity: c.capacity, income: Math.round(crowd * ticketPrice(c) * t.price), demand: want, price };
}

/** A full, happy ground lifts the side a little (about −0.5% to +1%). */
export function atmosphereLift(s: GameState, f: Fixture) {
  if (f.homeId !== s.userClubId || f.neutral) return 1;
  const g = expectedGate(s, f), full = g.crowd / Math.max(1, g.capacity);
  return 1 + clamp((full - 0.85) * 0.03 + (fansOf(s).mood - 60) / 5000, -0.005, 0.01);
}

/** Your next home game this season that hasn't been played. */
export function nextHomeGame(s: GameState) {
  return s.fixtures.filter((f) => f.homeId === s.userClubId && !f.result && !f.neutral && f.comp !== 'friendly' && f.matchday >= s.matchday).sort((a, b) => a.matchday - b.matchday)[0];
}

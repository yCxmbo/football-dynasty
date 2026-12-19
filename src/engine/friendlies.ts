/* Pre-season friendlies and tours. Arranged before the first game of the season; played on the weekends
   before it. They don't count for stats or records; each one played sharpens your team for the opening weeks. */
import type { Rng } from './rng';
import { reindexTvRounds } from './calendar-tv-reindex';
import type { Fixture, GameState } from './types';

export interface FriendlyOffer { clubId: string; kind: 'home' | 'tour'; region?: string; fee: number }

/* Summer tours: one a summer, against a big club from abroad, in one of five regions. Each pays a fee and wins
   fans there (fans abroad lift merchandise income, and fade 5 points a season); the long-haul ones tire the
   touring players and take a little sharpness off the first two league games. Europe is short-haul and pays less. */
export interface TourRegion { region: string; base: number; long: boolean; market: number }
export const TOURS: TourRegion[] = [
  { region: 'USA', base: 3_000_000, long: true, market: 20 }, { region: 'Middle East and Asia', base: 4_000_000, long: true, market: 25 },
  { region: 'South America', base: 2_500_000, long: true, market: 15 }, { region: 'Africa', base: 2_000_000, long: true, market: 12 },
  { region: 'Europe', base: 2_000_000, long: false, market: 10 },
];
export const tourOf = (region?: string) => TOURS.find((t) => t.region === region);
/** Fans a tour would win (they matter more for a bigger club). */
export const tourFans = (s: GameState, t: TourRegion) => Math.round(t.market * Math.min(1.25, Math.max(0.5, (s.clubs[s.userClubId]?.reputation ?? 60) / 80)));
/** Merchandise lift from fans abroad: 1 + all of them / 400. */
export const abroadFactor = (s: GameState) => 1 + Object.values(s.fansAbroad ?? {}).reduce((a, x) => a + x, 0) / 400;
/** At the season's turn fans abroad fade a little. */
export function fadeFansAbroad(s: GameState) {
  if (!s.fansAbroad) return;
  for (const k of Object.keys(s.fansAbroad)) s.fansAbroad[k] = Math.max(0, s.fansAbroad[k] - 5);
}
export const MAX_FRIENDLIES = 3;

/** Offers for the coming pre-season: lower-league clubs at home, and tours against big clubs abroad. */
export function makeFriendlyOffers(s: GameState, rng: Rng) {
  const us = s.clubs[s.userClubId];
  const home = Object.values(s.clubs).filter((c) => c.country === us.country && c.league && c.id !== us.id && c.reputation < us.reputation - 5);
  // tour opponents: big clubs from other countries (summer tours are often between giants, far from home)
  const big = Object.values(s.clubs).filter((c) => c.league && c.country !== us.country && c.reputation >= Math.min(75, us.reputation));
  const pick = <T,>(list: T[], n: number) => { const out: T[] = []; const pool = [...list]; while (out.length < n && pool.length) out.push(pool.splice(rng.int(0, pool.length - 1), 1)[0]); return out; };
  const fee = (base: number) => Math.round((base * us.reputation * us.reputation) / 8100 / 100_000) * 100_000;
  s.friendlyOffers = [
    ...pick(home, 2).map((c) => ({ clubId: c.id, kind: 'home' as const, fee: homeGate(s) })),
    ...pick(big, TOURS.length).map((c, i) => ({ clubId: c.id, kind: 'tour' as const, region: TOURS[i].region, fee: fee(TOURS[i].base) })),
  ];
}

export const friendliesArranged = (s: GameState) => s.fixtures.filter((f) => f.comp === 'friendly' && !f.testimonialFor);
export const canArrange = (s: GameState) => s.matchday === 1 && friendliesArranged(s).length < MAX_FRIENDLIES;

/** Puts a friendly on the weekend before the earliest game, shifting the calendar. */
export function arrangeFriendly(s: GameState, clubId: string): string | null {
  const offer = s.friendlyOffers?.find((o) => o.clubId === clubId);
  if (!offer) return 'That offer is no longer open.';
  if (s.matchday !== 1) return 'Friendlies can only be arranged before the first game of the season.';
  if (friendliesArranged(s).length >= MAX_FRIENDLIES) return `Up to ${MAX_FRIENDLIES} friendlies in a pre-season.`;
  if (offer.kind === 'tour' && friendliesArranged(s).some((f) => f.round.endsWith('tour'))) return 'One tour a summer.';
  const first = new Date(s.calendar[0].date + 'T12:00:00Z');
  first.setUTCDate(first.getUTCDate() - 7);
  for (const f of s.fixtures) f.matchday += 1;
  const calendar: GameState['calendar'] = [{ index: 1, date: first.toISOString().slice(0, 10), week: Math.min(0, s.calendar[0].week - 1), day: 'Sat', entries: [{ comp: 'friendly', round: offer.kind === 'tour' ? `${offer.region} tour` : 'Friendly' }] }, ...s.calendar.map((slot, i) => ({ ...slot, index: i + 2 }))];
  const tvRounds = reindexTvRounds(s, calendar, new Set());
  s.calendar = calendar;
  if (tvRounds) s.tvRounds = tvRounds;
  const tour = offer.kind === 'tour';
  (s.friendlyFees ??= {});
  const f: Fixture = { id: `x${s.nextId++}`, comp: 'friendly', round: tour ? `${offer.region} tour` : 'Friendly', matchday: 1, date: s.calendar[0].date,
    homeId: tour ? clubId : s.userClubId, awayId: tour ? s.userClubId : clubId, ...(tour ? { neutral: true } : {}) } as Fixture;
  s.fixtures.push(f);
  s.friendlyFees![f.id] = tour ? offer.fee : homeGate(s);
  // one tour a summer: the other tour offers lapse
  s.friendlyOffers = s.friendlyOffers!.filter((o) => o.clubId !== clubId && !(tour && o.kind === 'tour'));
  return null;
}

/** A home friendly fills about 40% of the ground at friendly prices. */
export const homeGate = (s: GameState) => { const us = s.clubs[s.userClubId]; return Math.round(us.capacity * 0.4) * Math.round(10 + us.reputation * 0.3); };

/** After a friendly: money, and for tours a little reputation. Returns a line for the inbox. */
export function afterFriendly(s: GameState, f: Fixture) {
  const us = s.clubs[s.userClubId];
  const tour = f.round.endsWith('tour');
  const earned = s.friendlyFees?.[f.id] ?? homeGate(s);
  us.balance += earned;
  if (s.ledger) s.ledger.income.gate += earned;
  if (tour) us.reputation = Math.min(95, us.reputation + 1);
  s.preseason = (s.preseason ?? 0) + 1;
  const region = tour ? f.round.replace(/ tour$/, '') : undefined, t = tourOf(region);
  let fans = 0;
  if (t) {
    fans = tourFans(s, t);
    s.fansAbroad = { ...(s.fansAbroad ?? {}), [t.region]: Math.min(100, (s.fansAbroad?.[t.region] ?? 0) + fans) };
    if (t.long) {
      // long flights: the touring players come back tired, and a little short of sharpness for the first two games
      const mine = f.homeId === s.userClubId ? f.result?.ratings.home : f.result?.ratings.away;
      for (const r of mine ?? []) { const p = s.players[r.playerId]; if (p && r.minutes > 0) p.condition = Math.max(60, (p.condition ?? 100) - 8); }
      s.tourLag = s.year;
    }
  }
  return { earned, tour, fans, long: !!t?.long, region };
}

/** Sharpness from friendlies: a small boost in the first five league weeks. */
export const sharpness = (s: GameState, week: number) => (week >= 1 && week <= 5 ? 1 + Math.min(MAX_FRIENDLIES, s.preseason ?? 0) * 0.01 : 1) * (s.tourLag === s.year && week >= 1 && week <= 2 ? 0.99 : 1);

/** The edge an in-house game (inhouse.ts) gives your starters in a match within the following week: half a percent. */
export function inHouseEdge(s: GameState, matchDate: string | undefined) {
  const d = s.inHouse?.date;
  if (!d || !matchDate) return 1;
  const gap = (Date.parse(matchDate) - Date.parse(d)) / 86_400_000;
  return gap > 0 && gap <= 7 ? 1.005 : 1;
}

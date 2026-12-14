/* Deadline day, live: the last day of your transfer window, hour by hour from 09:00 until the window shuts at
   midnight. Computer clubs in your country do their business through the day (each club has its hour), clubs make
   late bids for your players that lapse after two hours, and agents call with players who could be signed before
   the close. In winter this is your country's January business, done during the day rather than after it; in summer
   it is a smaller wave of late deals. A summary goes to the inbox at midnight. Moving on (or simming) finishes the day. */
import { pName } from './namesakes';
import { isHuman } from './humans';
import { squadOf } from './index';
import { marketFee, runMarket, spendable } from './market';
import { createRng } from './rng';
import { signingBlocked } from './rules';
import { bidLines, inbox, newBid } from './transfers';
import { FREE_AGENT, seasonLabel, type GameState, type Player } from './types';
import { dateOf as today, openWindow, windowEventCandidates, usesIndependentWindows, type WindowDates } from './windows';
import { independentMarketEvent } from './independent-market-events';
import { agentOf } from './agents';

export const OPEN = 9, CLOSE = 23;
/** Summer deadline: each club's chance of doing late business (more than January's). */
const SUMMER_CHANCE = 0.3;
export type TickerKind = 'info' | 'deal' | 'bid' | 'approach' | 'in' | 'out' | 'lapsed';
export interface TickerItem { hour: number; kind: TickerKind; text: string; playerId?: string; bidId?: string; fee?: number; /** A deal in another country. */ abroad?: boolean }
export interface DeadlineState { date: string; window: 'Summer' | 'Winter'; hour: number; ticker: TickerItem[]; bidUntil: Record<string, number>; squad: string[]; done: boolean; marketAlreadySettled?: boolean }

const m1 = (v: number) => `${Math.round(v / 1e5) / 10}M`;
const hash = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const userCountry = (s: GameState) => s.clubs[s.userClubId]?.country;

/** Your window that closes today, if any. */
export function closingWindow(s: GameState): WindowDates | undefined {
  const d = today(s);
  return windowEventCandidates(s, userCountry(s)).find((w) => w.to === d);
}

/** Deadline day is on, and not yet finished. */
export function deadlinePending(s: GameState) {
  if (s.career?.sacked || !s.clubs[s.userClubId]?.league) return false;
  const w = closingWindow(s);
  return !!w && !(s.deadline?.date === w.to && s.deadline.done);
}
export const deadlineLive = (s: GameState) => !!s.deadline && !s.deadline.done && s.deadline.date === today(s);

/** Opens deadline day at 09:00. In winter, your country's January market moves into the day. */
export function startDeadline(s: GameState): DeadlineState | undefined {
  const w = closingWindow(s);
  if (!w) return undefined;
  if (s.deadline?.date === w.to) return s.deadline;
  s.deadline = { date: w.to, window: w.name, hour: OPEN, ticker: [], bidUntil: {}, squad: squadOf(s, s.userClubId).map((p) => p.id), done: false };
  // the business normally done the day after the winter window closes happens today instead
  const country = userCountry(s);
  if (country && usesIndependentWindows(s, country)) {
    const event = independentMarketEvent(country, w);
    const log = (s.windowLog ??= {});
    s.deadline.marketAlreadySettled = !!log[event.key];
    log[event.key] = true;
  } else if (w.name === 'Winter') (s.windowLog ??= {})[`${s.year}:market-${country}`] = true;
  s.deadline.ticker.push({ hour: OPEN, kind: 'info', text: `Deadline day: the ${w.label} shuts at midnight. Phones are ringing.` });
  hourEvents(s);
  return s.deadline;
}

/** Moves deadline day on by an hour; past 23:00 the window shuts. */
export function deadlineTick(s: GameState) {
  const dl = s.deadline;
  if (!dl || dl.done) return;
  if (dl.hour >= CLOSE) { closeDeadline(s); return; }
  dl.hour += 1;
  hourEvents(s);
}

/** Runs the day on until it shuts, or until a new bid for one of your players needs an answer. */
export function skipDeadline(s: GameState) {
  const bids = () => s.deadline?.ticker.filter((t) => t.kind === 'bid').length ?? 0;
  const start = bids();
  for (let i = 0; i < 24 && s.deadline && !s.deadline.done && bids() === start; i++) deadlineTick(s);
}

/** Runs the rest of the day at once. */
export function finishDeadline(s: GameState) {
  for (let i = 0; i < 24 && s.deadline && !s.deadline.done; i++) deadlineTick(s);
}

/** The club that does its business at a given hour (spread over the day). */
const hourOf = (clubId: string, date: string) => OPEN + (hash(clubId + date) % (CLOSE - OPEN + 1));

function hourEvents(s: GameState) {
  const dl = s.deadline!, h = dl.hour;
  const rng = createRng((s.seed ^ hash(dl.date) ^ Math.imul(h + 1, 0x9e3779b1)) >>> 0);
  const us = s.clubs[s.userClubId], country = userCountry(s);
  // bids that have run out of time
  for (const [id, until] of Object.entries(dl.bidUntil)) {
    const b = s.bids.find((x) => x.id === id);
    if (b?.status === 'open' && until <= h) { b.status = 'expired'; dl.ticker.push({ hour: h, kind: 'lapsed', text: `${s.clubs[b.fromClubId]?.name} withdraw their offer for ${s.players[b.playerId]?.name}.`, playerId: b.playerId }); }
  }
  // computer clubs' business: each club in its hour
  const closing = closingWindow(s);
  const event = country && closing && usesIndependentWindows(s, country) ? independentMarketEvent(country, closing) : undefined;
  const deals = dl.marketAlreadySettled ? [] : runMarket(s, rng, event?.window ?? (dl.window === 'Winter' ? 'January' : 'Summer'), seasonLabel(event?.year ?? s.year), country, { buyer: (id) => hourOf(id, dl.date) === h, keepRumours: h < CLOSE, light: !event && dl.window === 'Summer', chance: event ? undefined : SUMMER_CHANCE });
  for (const p of deals) {
    const t = s.records?.deals?.find((x) => x.playerId === p.id); // the deal just recorded (fee and seller)
    const fee = t?.fee ?? marketFee(s, p), from = t?.from ?? '';
    dl.ticker.push({ hour: h, kind: 'deal', text: `${s.clubs[p.clubId].name} sign ${pName(p)}${from ? ` from ${from}` : ''} for ${m1(fee)}.`, playerId: p.id, fee });
  }
  // summer: a deal abroad, from a country whose window is still open
  if (dl.window === 'Summer' && rng.chance(0.3)) abroad(s, rng, h);
  // a late bid for one of your players: likelier as the clock runs down
  if (rng.chance(0.04 + 0.015 * (h - OPEN))) {
    const mine = squadOf(s, s.userClubId).filter((p) => p.squad === 'First team' && !p.loan && p.injuredFor <= 0 && p.age <= 31 && !s.bids.some((b) => b.playerId === p.id && b.status === 'open'))
      .sort((a, b) => b.ability - a.ability).slice(0, 16);
    const p = mine.length ? mine[rng.int(0, mine.length - 1)] : undefined;
    if (p) {
      const fee = Math.round((marketFee(s, p) * (1 + rng.next() * 0.35)) / 100_000) * 100_000;
      const buyers = Object.values(s.clubs).filter((c) => !isHuman(s, c.id) && c.league && c.reputation >= us.reputation - 10 && spendable(s, c.id) >= fee);
      if (buyers.length) {
        const c = buyers[rng.int(0, buyers.length - 1)];
        const bid = newBid(s, p, c.id, fee);
        const until = Math.min(h + 2, CLOSE + 1);
        dl.bidUntil[bid.id] = until;
        dl.ticker.push({ hour: h, kind: 'bid', text: `${c.name} bid ${m1(fee)} for ${pName(p)}. They want an answer by ${until > CLOSE ? 'midnight' : `${until}:00`}.`, playerId: p.id, bidId: bid.id, fee });
        inbox(s, { category: 'transfers', from: c.name, role: 'Sporting director', subject: `Deadline-day bid for ${pName(p)}: ${m1(fee)}`, body: [`A late move: ${c.name} offer ${m1(fee)} for ${pName(p)}. His value is about ${m1(p.value)}.`, ...bidLines(bid), `The offer stands until ${until > CLOSE ? 'the window closes' : `${until}:00`}.`], bidId: bid.id, playerId: p.id });
      }
    }
  }
  // an agent calls with a player you could still sign
  if ([11, 14, 17, 20].includes(h) && rng.chance(0.6)) {
    const p = approach(s, rng);
    if (p) dl.ticker.push({ hour: h, kind: 'approach', text: `${agentOf(s, p).name} call: ${pName(p)} (${p.pos}, ${p.age}) could leave ${s.clubs[p.clubId]?.name ?? 'his club'} tonight for around ${m1(marketFee(s, p))}.`, playerId: p.id, fee: marketFee(s, p) });
  }
  // your own business since the last hour
  const now = new Set(squadOf(s, s.userClubId).map((p) => p.id)), before = new Set(dl.squad);
  for (const id of now) if (!before.has(id)) dl.ticker.push({ hour: h, kind: 'in', text: `Done deal: ${s.players[id].name} joins us.`, playerId: id });
  for (const id of before) if (!now.has(id) && s.players[id]) dl.ticker.push({ hour: h, kind: 'out', text: `${s.players[id].name} leaves${s.players[id].clubId !== FREE_AGENT && s.clubs[s.players[id].clubId] ? ` for ${s.clubs[s.players[id].clubId].name}` : ''}.`, playerId: id });
  dl.squad = [...now];
}

/** One deal in another country whose summer window is still open today (a big club there buys). */
function abroad(s: GameState, rng: ReturnType<typeof createRng>, h: number) {
  const dl = s.deadline!, mine = userCountry(s);
  const open = s.world.countries.filter((c) => c.id !== mine && !usesIndependentWindows(s, c.id) && openWindow(s, c.id)?.name === 'Summer');
  if (!open.length) return;
  const country = open[rng.int(0, open.length - 1)];
  const buyers = Object.values(s.clubs).filter((c) => c.country === country.id && c.league && c.reputation >= 60);
  if (!buyers.length) return;
  const buyer = buyers[rng.int(0, buyers.length - 1)].id;
  for (const p of runMarket(s, rng, 'Summer', seasonLabel(s.year), country.id, { buyer: (id) => id === buyer, keepRumours: true, light: true, chance: 1 })) {
    const t = s.records?.deals?.find((x) => x.playerId === p.id);
    const fee = t?.fee ?? marketFee(s, p);
    dl.ticker.push({ hour: h, kind: 'deal', text: `Abroad · ${country.name}: ${s.clubs[p.clubId].name} sign ${pName(p)}${t?.from ? ` from ${t.from}` : ''} for ${m1(fee)}.`, playerId: p.id, fee, abroad: true });
  }
}

/** A player an agent might offer: would get into your squad, at a fee you could just about manage. */
function approach(s: GameState, rng: ReturnType<typeof createRng>): Player | undefined {
  const us = s.clubs[s.userClubId];
  const ft = squadOf(s, s.userClubId).filter((p) => p.squad === 'First team').map((p) => p.ability).sort((a, b) => b - a);
  const bar = ft[13] ?? ft[ft.length - 1] ?? 80;
  const budget = us.transferBudget * 1.1;
  const options = Object.values(s.players).filter((p) => !isHuman(s, p.clubId) && p.clubId !== FREE_AGENT && s.clubs[p.clubId]?.league && !p.loan && !p.preContract
    && p.squad === 'First team' && p.age >= 18 && p.age <= 30 && p.ability >= bar && p.ability <= bar + 18 && s.clubs[p.clubId].reputation <= us.reputation + 5
    && marketFee(s, p) <= budget && !signingBlocked(s, p.age) && !(s.deadline?.ticker.some((t) => t.playerId === p.id)));
  return options.length ? options[rng.int(0, options.length - 1)] : undefined;
}

/** Midnight: the window shuts. Open deadline-day bids lapse and the day's summary goes to the inbox. */
function closeDeadline(s: GameState) {
  const dl = s.deadline!;
  for (const id of Object.keys(dl.bidUntil)) { const b = s.bids.find((x) => x.id === id); if (b?.status === 'open') b.status = 'expired'; }
  dl.ticker.push({ hour: 24, kind: 'info', text: 'Midnight: the window has shut.' });
  dl.done = true;
  const deals = dl.ticker.filter((t) => t.kind === 'deal' && !t.abroad).sort((a, b) => (b.fee ?? 0) - (a.fee ?? 0));
  const ins = dl.ticker.filter((t) => t.kind === 'in'), outs = dl.ticker.filter((t) => t.kind === 'out');
  const bids = dl.ticker.filter((t) => t.kind === 'bid');
  const country = s.world.countries.find((k) => k.id === userCountry(s))?.name ?? 'the league';
  inbox(s, { category: 'transfers', from: 'Director of football', subject: `Deadline day: ${deals.length} ${deals.length === 1 ? 'deal' : 'deals'} in ${country}`, body: [
    deals.length ? `The biggest: ${deals.slice(0, 3).map((t) => t.text.replace(/\.$/, '')).join('; ')}.` : 'A quiet day around the league: nobody did any business.',
    ins.length || outs.length ? `Our business: ${[...ins.map((t) => `${s.players[t.playerId!]?.name} in`), ...outs.map((t) => `${s.players[t.playerId!]?.name} out`)].join(', ')}.` : 'We did no business today.',
    ...(bids.length ? [`${bids.length} late ${bids.length === 1 ? 'bid' : 'bids'} came in for our players.`] : []),
    'The window is shut: no more signings until it opens again.',
  ] });
}

/** For tests and the UI: the hour as a clock. */
export const clock = (h: number) => (h >= 24 ? '00:00' : `${String(h).padStart(2, '0')}:00`);

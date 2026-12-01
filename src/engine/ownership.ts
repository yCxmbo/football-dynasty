/* Who owns each club, and what that means: members who are patient but careful with money, a local businessman,
   a benefactor who pours money in and wants it back in trophies, investment funds that want the books to add up,
   state-backed owners with deep pockets and short patience, and trading clubs that live off selling players on.
   Owners shape every club's budgets at the end of the season, how long your board waits before it sacks you,
   and how ambitious the club's vision is. Takeovers change the owner (yours and, now and then, any other
   club's), and the board can look for a minority investor. Owners are worked out from the club the first time
   they're needed (real clubs with well-known models get theirs) and stored only once something changes. */
import type { Rng } from './rng';
import type { GameState } from './types';

export type OwnerKind = 'members' | 'local' | 'benefactor' | 'investment' | 'state' | 'trading';
export interface Owner {
  kind: OwnerKind;
  /** Who they are, in a few words. */
  name: string;
  /** The season they took over (undefined: since before the career began). */
  since?: number;
  /** A minority investor brought in by the board, the season it happened. */
  investor?: number;
}

export interface OwnerProfile {
  label: string;
  desc: string;
  /** Multiplies the season's transfer and wage budgets. */
  transfer: number; wages: number;
  /** Money put in at the end of each season, per reputation point. */
  injection: number;
  /** Raises the board's sack line (positive: sacks sooner). */
  impatience: number;
  /** Added to the vision's ambition. */
  ambition: number;
  /** Share of the season's player sales added to the next transfer budget. */
  reinvest: number;
}

export const OWNERS: Record<OwnerKind, OwnerProfile> = {
  members: { label: 'Owned by its members', desc: 'Patient and careful: modest budgets, no money put in, and a board that gives you time.', transfer: 0.85, wages: 0.95, injection: 0, impatience: -6, ambition: 0, reinvest: 0 },
  local: { label: 'A local owner', desc: 'A businessman from the area: ordinary budgets and ordinary patience.', transfer: 1, wages: 1, injection: 0, impatience: 0, ambition: 0, reinvest: 0 },
  benefactor: { label: 'A benefactor', desc: 'Puts money in every season and wants trophies for it: bigger budgets, higher targets, less patience.', transfer: 1.3, wages: 1.1, injection: 150_000, impatience: 5, ambition: 1, reinvest: 0 },
  investment: { label: 'An investment fund', desc: 'Wants the books to add up: tight wages, half of player sales back to spend, steady patience.', transfer: 0.8, wages: 0.92, injection: 0, impatience: 2, ambition: 0, reinvest: 0.5 },
  state: { label: 'State-backed owners', desc: 'Very deep pockets and the highest expectations: huge budgets, and the sack comes quickly.', transfer: 1.8, wages: 1.25, injection: 400_000, impatience: 9, ambition: 1, reinvest: 0 },
  trading: { label: 'A trading club', desc: 'Buys young, sells high: a small budget of its own, but most of what you sell players for is yours to spend.', transfer: 0.6, wages: 0.95, injection: 0, impatience: -2, ambition: 0, reinvest: 0.8 },
};

const NAMES: Record<OwnerKind, string[]> = {
  members: ['the club\'s members'],
  local: ['a local businessman', 'a local family', 'a regional construction magnate'],
  benefactor: ['an overseas billionaire', 'a wealthy benefactor', 'a tech entrepreneur'],
  investment: ['an investment fund', 'a private equity firm', 'a sports investment group', 'a multi-club ownership group'],
  state: ['a sovereign wealth fund', 'a state-backed investment group'],
  trading: ['owners who trade players', 'a data-driven owner'],
};

/** Clubs with well-known ownership models in the real world (by club id). */
const REAL: Record<string, OwnerKind> = {
  'eng-mancity': 'state', 'eng-newcastle': 'state', 'fra-psg': 'state', 'ksa-hilal': 'state', 'ksa-nassr': 'state', 'ksa-ittihad': 'state', 'ksa-ahli': 'state',
  'esp-realmadrid': 'members', 'esp-barcelona': 'members', 'esp-athletic': 'members', 'esp-osasuna': 'members', 'ger-bayern': 'members', 'ger-stpauli': 'members', 'ger-union': 'members',
  'eng-brighton': 'trading', 'eng-brentford': 'trading', 'ita-udinese': 'trading', 'ita-atalanta': 'trading', 'fra-lille': 'trading', 'ger-hoffenheim': 'benefactor',
  'eng-chelsea': 'investment', 'eng-manutd': 'investment', 'eng-liverpool': 'investment', 'eng-arsenal': 'investment', 'ita-milan': 'investment', 'ita-inter': 'investment', 'fra-lyon': 'investment', 'eng-crystalpalace': 'investment',
  'ger-leipzig': 'benefactor', 'ger-leverkusen': 'benefactor', 'ger-wolfsburg': 'benefactor', 'ita-como': 'benefactor', 'ita-juventus': 'local', 'ita-napoli': 'local',
};
/** Countries where clubs are mostly owned by their members. */
const MEMBERS_COUNTRIES = new Set(['ger', 'arg', 'bra', 'por']);

const hashOf = (str: string) => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return h >>> 0; };

/** The club's owner as it stands (built from the club when nothing is stored; building it stores nothing). */
export function ownerOf(s: GameState, clubId: string): Owner {
  const stored = s.owners?.[clubId];
  if (stored) return stored;
  const c = s.clubs[clubId];
  const h = hashOf(clubId);
  let kind: OwnerKind = REAL[clubId] ?? 'local';
  if (!REAL[clubId] && c) {
    const country = c.country, r = c.reputation, roll = (h % 100) / 100;
    if (c.reserve) kind = 'members';
    else if (MEMBERS_COUNTRIES.has(country)) kind = roll < 0.7 ? 'members' : roll < 0.85 ? 'trading' : 'local';
    else if (country === 'ksa') kind = r >= 70 ? 'state' : roll < 0.6 ? 'local' : 'benefactor';
    else if (country === 'usa') kind = roll < 0.7 ? 'investment' : 'benefactor';
    else if (['ned', 'bel'].includes(country)) kind = roll < 0.45 ? 'trading' : roll < 0.75 ? 'local' : 'investment';
    else if (r >= 78) kind = roll < 0.45 ? 'investment' : roll < 0.8 ? 'local' : 'benefactor';
    else kind = roll < 0.4 ? 'local' : roll < 0.65 ? 'investment' : roll < 0.85 ? 'trading' : 'benefactor';
  }
  const names = NAMES[kind];
  return { kind, name: names[h % names.length] };
}

const setOwner = (s: GameState, clubId: string, o: Owner) => { (s.owners ??= {})[clubId] = o; };

/** End of season, after the board sets its budgets: the owner's hand on them. `sales` is the season's player sales. */
export function applyOwner(s: GameState, clubId: string, sales = 0) {
  const c = s.clubs[clubId];
  const p = OWNERS[ownerOf(s, clubId).kind];
  const inject = Math.round(p.injection * c.reputation);
  c.balance += inject;
  c.transferBudget = Math.max(250_000, Math.round((c.transferBudget * p.transfer + inject * 0.6 + sales * p.reinvest) / 50_000) * 50_000);
  c.wageBudget = Math.round(c.wageBudget * p.wages / 1000) * 1000;
  return inject;
}

/** How much higher (or lower) than usual the board's sack line is. */
export const impatience = (s: GameState, clubId: string) => OWNERS[ownerOf(s, clubId).kind].impatience;
/** Extra ambition in the club's vision. */
export const ownerAmbition = (s: GameState, clubId: string) => OWNERS[ownerOf(s, clubId).kind].ambition + (ownerOf(s, clubId).investor !== undefined ? 1 : 0);

/** A takeover: the new owners and the immediate money they bring (or take away). */
export function takeOver(s: GameState, clubId: string, kind: OwnerKind, rng: Rng): Owner {
  const c = s.clubs[clubId];
  const o: Owner = { kind, name: rng.pick(NAMES[kind]), since: s.year + 1 };
  setOwner(s, clubId, o);
  if (kind === 'state') { c.balance += c.reputation * 2_000_000; c.reputation = Math.min(99, c.reputation + 4); }
  else if (kind === 'benefactor') { c.balance += c.reputation * 600_000; c.reputation = Math.min(99, c.reputation + 2); }
  else if (kind === 'investment' || kind === 'trading') c.transferBudget = Math.round(c.transferBudget * 0.8);
  return o;
}

/** Which kind of owner buys a club: big clubs attract the deep pockets. */
export function bidderKind(s: GameState, clubId: string, rng: Rng): OwnerKind {
  const r = s.clubs[clubId].reputation;
  const roll = rng.next();
  if (r >= 75 && roll < 0.15) return 'state';
  if (roll < 0.45) return 'investment';
  if (roll < 0.7) return 'benefactor';
  if (roll < 0.85) return 'trading';
  return 'local';
}

/** At the season's turn, now and then: computer-run clubs change hands. Returns the news, if any (your league's first). */
export function worldTakeovers(s: GameState, rng: Rng, isHumanClub: (id: string) => boolean): Array<{ clubId: string; owner: Owner; text: string }> {
  const out: Array<{ clubId: string; owner: Owner; text: string }> = [];
  for (const c of Object.values(s.clubs)) {
    if (!c.league || c.reserve || isHumanClub(c.id) || ownerOf(s, c.id).kind === 'members') continue;
    if (!rng.chance(c.reputation >= 80 ? 0.006 : 0.012)) continue;
    const kind = bidderKind(s, c.id, rng);
    if (kind === ownerOf(s, c.id).kind) continue;
    const o = takeOver(s, c.id, kind, rng);
    out.push({ clubId: c.id, owner: o, text: `${c.name} have been taken over by ${o.name}.` });
  }
  const mine = s.clubs[s.userClubId]?.league;
  return out.sort((a, b) => Number(s.clubs[b.clubId].league === mine) - Number(s.clubs[a.clubId].league === mine) || s.clubs[b.clubId].reputation - s.clubs[a.clubId].reputation);
}

/** The board looks for a minority investor (once per owner): money now, and higher expectations from then on. */
export function seekInvestor(s: GameState, clubId: string): { ok: boolean; text: string; amount?: number } {
  const o = { ...ownerOf(s, clubId) };
  const c = s.clubs[clubId];
  if (o.kind === 'members') return { ok: false, text: 'The members voted it down: the club won\'t sell a stake.' };
  if (o.kind === 'state') return { ok: false, text: 'The owners don\'t need anyone else\'s money.' };
  if (o.investor !== undefined) return { ok: false, text: 'A minority investor has already bought in under these owners.' };
  const amount = Math.round(c.reputation * c.reputation * 4_000 / 100_000) * 100_000;
  c.balance += amount;
  c.transferBudget += Math.round(amount * 0.6 / 100_000) * 100_000;
  o.investor = s.year;
  setOwner(s, clubId, o);
  return { ok: true, text: `A minority investor buys a stake for ${Math.round(amount / 1e5) / 10}M; most of it goes on transfers. They will expect more.`, amount };
}

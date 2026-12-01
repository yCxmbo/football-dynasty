/* Spending rules. Each league caps a club's squad cost against its income: players' wages for a year, plus a third
   of the season's net transfer spend (spread over a typical contract), divided by a year's expected income (TV,
   gate, sponsorship, merchandise). The limit is 90% unless a league sets its own (`costLimit` in the world file);
   most clubs run at 55–80%.
   Checked at the end of each season, a club over the limit moves up a ladder; a season within it steps back down:
     1 a warning · 2 a fine (5% of a year's income) · 3 a transfer ban for the coming summer window (no buying or
     borrowing; selling is fine) · 4 and on: six points off next season.
   Computer-run clubs follow it too, but after a fine they cut wages and start again. */
import { asClub, isHuman } from './humans';
import { clubsInLeague, leagueDef, leagueTableOf, roundsOf } from './competitions';
import { attendance, baseCommercialPerYear, merchandisePerWeek, sponsorshipPerWeek, ticketPrice } from './finance';
import { wageBillOf } from './index';
import type { GameState } from './types';
import { dateOf, windowsFor } from './windows';
import { blockedSigning } from './scenarios';

export const DEFAULT_COST_LIMIT = 0.9;
export const DEDUCTION = 6;
export interface RulesState { strikes: Record<string, number>; /** Club id → last day of its transfer ban (ISO). */ bans: Record<string, string> }
export interface CostRatio { ratio: number; limit: number; wages: number; transfers: number; income: number }
export interface Verdict { clubId: string; ratio: number; limit: number; level: number; fine?: number; banUntil?: string; deduction?: number }

export const costLimit = (s: GameState, leagueId?: string) => leagueDef(s, leagueId)?.costLimit ?? DEFAULT_COST_LIMIT;

/** A club's squad cost against its income, for a year at the current rate. */
export function costRatio(s: GameState, clubId: string): CostRatio {
  const c = s.clubs[clubId];
  const l = leagueDef(s, c?.league);
  if (!c || !l) return { ratio: 0, limit: DEFAULT_COST_LIMIT, wages: 0, transfers: 0, income: 1 };
  const t = leagueTableOf(s, l.id), n = clubsInLeague(s, l.id).length, rounds = roundsOf(s, l.id);
  const pos = Math.max(1, t.findIndex((r) => r.clubId === clubId) + 1 || Math.ceil(n / 2));
  const income = rounds * l.tv + (rounds / 2) * attendance(c, pos, n) * ticketPrice(c) + 52 * (sponsorshipPerWeek(c) + merchandisePerWeek(c));
  const wages = wageBillOf(s, clubId) * 52;
  let transfers = 0;
  if (isHuman(s, clubId)) asClub(s, clubId, () => {
    transfers = Math.max(0, (s.ledger?.expenses.transfers ?? 0) - (s.ledger?.income.sales ?? 0)) / 3;
  });
  return { ratio: (wages + transfers) / Math.max(1, income), limit: costLimit(s, l.id), wages, transfers, income };
}

/** The share of income a club's starting wages are kept within, where the world gives wages its model can't carry. */
export const STARTING_WAGE_SHARE = 0.85;

/** A new game: a club whose starting wages (a real wage bill, a reserve side funded by its parent) are more than its
    modelled income can carry gets estimated commercial income to carry them at 85%, moving with its reputation as
    real figures do. Clubs with real commercial figures or owners' funding keep them. Returns the clubs changed. */
export function carryStartingWages(s: GameState): string[] {
  const out: string[] = [];
  for (const c of Object.values(s.clubs)) {
    if (!c.league || c.commercial || c.ownerFunding) continue;
    const r = costRatio(s, c.id);
    if (r.ratio <= STARTING_WAGE_SHARE) continue;
    const extra = r.wages / STARTING_WAGE_SHARE - r.income;
    c.commercial = { perYear: Math.round(baseCommercialPerYear(c.reputation) + extra), reputation: c.reputation, estimated: true };
    out.push(c.id);
  }
  return out;
}

/** The rung a club is on (0: in the clear). */
export const strikesOf = (s: GameState, clubId: string) => s.rules?.strikes[clubId] ?? 0;
/** Whether a club is banned from buying and borrowing today. */
export function transferBanned(s: GameState, clubId: string, today: string) {
  const until = s.rules?.bans[clubId];
  return !!until && today <= until;
}

/** Season end: every league club judged. Returns the clubs that broke the rule (or got back within it). */
export function judgeSpending(s: GameState): Verdict[] {
  const r: RulesState = (s.rules ??= { strikes: {}, bans: {} });
  const out: Verdict[] = [];
  for (const c of Object.values(s.clubs)) {
    if (!c.league) continue;
    const cr = costRatio(s, c.id);
    const before = r.strikes[c.id] ?? 0;
    const over = cr.ratio > cr.limit;
    const level = over ? before + 1 : Math.max(0, before - 1);
    if (level) r.strikes[c.id] = level; else delete r.strikes[c.id];
    if (!over) continue;
    const v: Verdict = { clubId: c.id, ratio: cr.ratio, limit: cr.limit, level };
    const human = isHuman(s, c.id);
    if (level >= 2) {
      v.fine = Math.round(cr.income * 0.05 / 100_000) * 100_000;
      c.balance -= v.fine;
      if (human) asClub(s, c.id, () => { s.ledger.expenses.fines = (s.ledger.expenses.fines ?? 0) + v.fine!; });
      if (!human) { c.wageBudget = Math.round(c.wageBudget * 0.9 / 1000) * 1000; delete r.strikes[c.id]; v.level = 2; } // computer clubs fix it
    }
    if (human && level >= 3) {
      const w = windowsFor(c.country, s.year + 1).find((x) => x.name === 'Summer');
      if (w) { v.banUntil = w.to; r.bans[c.id] = w.to; }
    }
    if (human && level >= 4) { v.deduction = DEDUCTION; (s.deductions ??= {})[c.id] = (s.deductions[c.id] ?? 0) + DEDUCTION; }
    out.push(v);
  }
  return out;
}

/** Why you may not sign or borrow a player of this age now (a scenario's rule, or a transfer ban), or null. */
export const signingBlocked = (s: GameState, age: number) => blockedSigning(s, age)
  ?? (transferBanned(s, s.userClubId, dateOf(s)) ? 'Transfer ban: the club broke the spending rules and may not sign or borrow players this window.' : null);

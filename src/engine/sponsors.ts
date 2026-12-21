import { weeklyDue } from './calendar-obligations';
import { dateOf } from './windows';
import { inAdministration } from './distress';
/* Your club's commercial deals and borrowing. Sponsors (shirt, kit, stadium naming) offer deals each summer: a
   yearly fee, a length, and a bonus for meeting the board's league target. Bank loans let you borrow against your
   club's standing, repaid weekly with interest. Computer-run clubs keep the simple sponsorship income. */
import { createRng } from './rng';
import { sponsorshipPerWeek } from './finance';
import type { GameState } from './types';

export type SponsorKind = 'shirt' | 'kit' | 'stadium';
export interface SponsorDeal { id: string; kind: SponsorKind; brand: string; perYear: number; bonus: number; seasons: number; from: number }
export interface Loan { id: string; amount: number; left: number; perWeek: number; rate: number; until: number; nextDueOn?: string }

export const KIND_LABEL: Record<SponsorKind, string> = { shirt: 'Shirt sponsor', kit: 'Kit supplier', stadium: 'Stadium naming rights' };
const SHARE: Record<SponsorKind, number> = { shirt: 0.55, kit: 0.3, stadium: 0.25 };
const A = ['North', 'Blue', 'Silver', 'Iron', 'Summit', 'Harbour', 'Crown', 'Falcon', 'Atlas', 'Meridian', 'Vertex', 'Orchard', 'Granite', 'Beacon', 'Swift', 'Lumen'];
const B = ['wind Air', 'line Bank', 'stone Energy', 'gate Insurance', 'peak Telecom', 'field Motors', 'way Logistics', 'bridge Capital', 'light Foods', 'point Sportswear', 'ridge Homes', 'wave Mobile'];

/** New offers use the same commercial market as ordinary sponsorship income. */
const yearly = (s: GameState) => sponsorshipPerWeek(s.clubs[s.userClubId]) * 52;

export const dealsOf = (s: GameState) => s.sponsors ?? [];
/** Weekly sponsorship income: your signed deals, plus the standard rate's share for each kind not signed yet
    (with nothing signed it is exactly the old flat rate). */
export function sponsorshipWeek(s: GameState, flat: number) {
  const d = dealsOf(s), total = SHARE.shirt + SHARE.kit + SHARE.stadium;
  const unsigned = (['shirt', 'kit', 'stadium'] as SponsorKind[]).filter((k) => !d.some((x) => x.kind === k)).reduce((a, k) => a + SHARE[k] / total, 0);
  return Math.round(d.reduce((a, x) => a + x.perYear, 0) / 52 + flat * unsigned);
}

/** Offers for deals that are free or ending this season. Seeded by the season, so they don't change. */
export function offers(s: GameState): SponsorDeal[] {
  const rng = createRng((s.seed ^ (s.year * 40503)) >>> 0);
  const held = new Set(dealsOf(s).filter((d) => d.from + d.seasons > s.year + 1).map((d) => d.kind));
  const base = yearly(s);
  const out: SponsorDeal[] = [];
  // every kind is drawn in the same order, then held kinds dropped: an offer never changes after you sign another
  for (const kind of ['shirt', 'kit', 'stadium'] as SponsorKind[]) {
    for (let i = 0; i < 2; i++) {
      const seasons = rng.int(1, 4);
      const perYear = Math.round((base * SHARE[kind] * (0.85 + rng.next() * 0.35) * (1 + (seasons - 1) * 0.04)) / 100_000) * 100_000;
      out.push({ id: `${kind}-${s.year}-${i}`, kind, brand: A[rng.int(0, A.length - 1)] + B[rng.int(0, B.length - 1)], perYear, bonus: Math.round((perYear * (0.1 + rng.next() * 0.2)) / 100_000) * 100_000, seasons, from: s.year });
    }
  }
  return out.filter((o) => !held.has(o.kind));
}

export function signDeal(s: GameState, id: string): string | null {
  const o = offers(s).find((x) => x.id === id);
  if (!o) return 'That offer is no longer on the table.';
  s.sponsors = [...dealsOf(s).filter((d) => d.kind !== o.kind), o];
  return null;
}
/** The stadium's name under a naming-rights deal. */
export const stadiumName = (s: GameState) => { const d = dealsOf(s).find((x) => x.kind === 'stadium'); return d ? `${d.brand.split(' ')[0]} Stadium` : undefined; };

/** Season end: bonuses for meeting the target, and deals that have run out. Returns lines for the inbox. */
export function sponsorSeasonEnd(s: GameState, targetMet: boolean): string[] {
  const out: string[] = [];
  const c = s.clubs[s.userClubId];
  for (const d of dealsOf(s)) {
    if (targetMet && d.bonus) { c.balance += d.bonus; if (s.ledger) s.ledger.income.sponsorship += d.bonus; out.push(`${d.brand} paid a ${Math.round(d.bonus / 1e5) / 10}M bonus for meeting the board's target.`); }
  }
  const ending = dealsOf(s).filter((d) => d.from + d.seasons <= s.year + 1);
  for (const d of ending) out.push(`Our ${KIND_LABEL[d.kind].toLowerCase()} deal with ${d.brand} has ended. New offers are on the Finances screen.`);
  s.sponsors = dealsOf(s).filter((d) => d.from + d.seasons > s.year + 1);
  return out;
}

/* ---------- bank loans ---------- */
export const loansOf = (s: GameState) => s.loans ?? [];
export const debt = (s: GameState) => loansOf(s).reduce((a, l) => a + l.left, 0);
/** Inherited principal and new bank repayment obligations, kept separate in the UI. */
export const totalDebt = (s: GameState) => debt(s) + (s.clubs[s.userClubId]?.inheritedDebt?.remaining ?? 0);
/** Reputation-based credit ceiling, less existing debt and any cash overdraft.
 * Round down so rounding cannot increase available credit beyond the ceiling.
 */
export const loanLimit = (s: GameState) => {
  const c = s.clubs[s.userClubId];
  if (inAdministration(c)) return 0;
  const headroom = (c?.reputation ?? 50) ** 2 * 12_000 - totalDebt(s) - Math.max(0, -(c?.balance ?? 0));
  return Math.max(0, Math.floor(headroom / 1_000_000) * 1_000_000);
};
export const loanRate = (s: GameState) => Math.round((0.045 + Math.max(0, 70 - (s.clubs[s.userClubId]?.reputation ?? 50)) * 0.001) * 1000) / 1000;

export function takeLoan(s: GameState, amount: number, seasons: number): string | null {
  if (!Number.isFinite(amount) || amount <= 0) return 'Choose an amount.';
  if (!Number.isInteger(seasons) || seasons < 1 || seasons > 5) return 'Choose a repayment period of one to five seasons.';
  if (amount > loanLimit(s)) return `The bank will lend up to ${Math.round(loanLimit(s) / 1e6)}M.`;
  const rate = loanRate(s), total = Math.round(amount * (1 + rate * seasons));
  const c = s.clubs[s.userClubId];
  c.balance += amount; c.transferBudget += Math.round(amount * 0.8);
  (s.loans ??= []).push({ id: `loan${s.nextId++}`, amount, left: total, perWeek: Math.ceil(total / (seasons * 52)), rate, until: s.year + seasons, ...(s.experimentalIndependentRollover ? { nextDueOn: weeklyDue(undefined,dateOf(s))?.nextDueOn } : {}) });
  return null;
}
/** Each finance week: repayments (weeks = how many weeks this round covers). */
export function repayLoans(s: GameState, weeks: number, date?: string) {
  const c = s.clubs[s.userClubId];
  for (const l of loansOf(s)) {
    if (date !== undefined) {
      const schedule = weeklyDue(l.nextDueOn,date);
      if (!schedule) continue;
      l.nextDueOn = schedule.nextDueOn;
      if (!schedule.due) continue;
    }
    const pay = Math.min(l.left, Math.round(l.perWeek * weeks));
    l.left -= pay; c.balance -= pay;
    if (s.ledger) s.ledger.expenses.staff += pay;
  }
  s.loans = loansOf(s).filter((l) => l.left > 0);
}
export function repayEarly(s: GameState, id: string): string | null {
  const l = loansOf(s).find((x) => x.id === id), c = s.clubs[s.userClubId];
  if (!l) return null;
  if (c.balance < l.left) return 'Not enough money in the bank to clear it.';
  c.balance -= l.left; s.loans = loansOf(s).filter((x) => x !== l);
  return null;
}

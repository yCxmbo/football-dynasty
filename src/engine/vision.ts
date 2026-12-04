import { clubValuation } from './valuation';
import { isHuman } from './humans';
import { inAdministration } from './distress';
import { acquisitionOffer, ownershipOf, contributeOwnerFunds, protectedOwnership, incomeExcludingOwnerFunds, type OwnershipKind } from './ownership';
/* The board's club vision: a long-term league objective and two style objectives, judged at the end of each
   season into the board's trust; requests to the board (once a season); and the occasional takeover that
   changes the money and the ambitions. */
import { clubsInLeague, leagueDef, leagueTableOf } from './competitions';
import { facilitiesOf, MAX_LEVEL } from './facilities';
import { squadOf } from './index';
import type { Rng } from './rng';
import type { Club, GameState } from './types';

export type GoalKind = 'league' | 'attacking' | 'youth' | 'wages' | 'financial';
export interface VisionGoal { kind: GoalKind; text: string; /** League goal: the position to reach (1 = win it), by the season starting in `by`. */ pos?: number; by?: number; status?: 'met' | 'on track' | 'behind' | 'failed'; last?: string }
export interface ClubVision { clubId: string; set: number; goals: VisionGoal[]; owners?: string; asked?: number }

/** Financial goals are added only to explicit owner profiles, preserving legacy visions. */
export function ownerFinancialGoal(c: Club): VisionGoal | undefined {
  const o = c.ownership;
  if (!o) return undefined;
  return { kind: 'financial', text: o.strategy === 'cost' ? 'Maintain nonnegative cash and a nonnegative financial result before owner financing and season-end prizes' : 'Maintain nonnegative cash and avoid financial administration' };
}

const size = (s: GameState, clubId: string) => { const r = s.clubs[clubId].reputation; return r >= 80 ? 'giant' : r >= 62 ? 'established' : 'small'; };

/** A new vision for a club: by its size and division. */
export function makeVision(s: GameState, clubId: string, owners?: string, ambition = 0, start = s.year): ClubVision {
  const c = s.clubs[clubId], l = leagueDef(s, c.league);
  const n = l ? clubsInLeague(s, l.id).length : 20;
  const sz = size(s, clubId);
  let league: VisionGoal;
  if (l && l.tier > 1) league = { kind: 'league', text: `Win promotion within ${3 - Math.min(1, ambition)} seasons`, pos: Math.max(1, l.promote), by: start + 2 - Math.min(1, ambition) };
  else if (sz === 'giant') league = { kind: 'league', text: `Win the league within ${3 - Math.min(1, ambition)} seasons`, pos: 1, by: start + 2 - Math.min(1, ambition) };
  else if (sz === 'established') { const top = Math.max(2, 4 - ambition); league = { kind: 'league', text: `Finish in the top ${top} within 3 seasons`, pos: top, by: start + 2 }; }
  else { const half = Math.max(4, Math.ceil(n / 2) - ambition * 2); league = { kind: 'league', text: `Reach the top ${half} within 3 seasons`, pos: half, by: start + 2 }; }
  const style: VisionGoal[] = sz === 'giant'
    ? [{ kind: 'attacking', text: 'Play attacking football: be among the league\'s top scorers' }, { kind: 'wages', text: 'Keep the wage bill within the budget' }]
    : sz === 'established'
      ? [{ kind: 'attacking', text: 'Play attacking football: be among the league\'s top scorers' }, { kind: 'youth', text: 'Give young players a chance: two aged 21 or under with ten games or more' }]
      : [{ kind: 'youth', text: 'Give young players a chance: two aged 21 or under with ten games or more' }, { kind: 'wages', text: 'Keep the wage bill within the budget' }];
  const financial = ownerFinancialGoal(c);
  return { clubId, set: start, goals: [league, ...style, ...(financial ? [financial] : [])], ...(owners ? { owners } : {}) };
}

/** Your club's vision (set the first time it is asked for, and again after a move or a takeover). */
export function visionOf(s: GameState): ClubVision {
  if (!s.vision || s.vision.clubId !== s.userClubId) s.vision = makeVision(s, s.userClubId);
  const goal = ownerFinancialGoal(s.clubs[s.userClubId]);
  if (goal && !s.vision.goals.some(g => g.kind === 'financial')) s.vision.goals.push(goal);
  return s.vision;
}

const wageBill = (s: GameState) => squadOf(s, s.userClubId).reduce((a, p) => a + p.wage, 0);

/** Judges the season (before the new one is set up): each goal's status and the change in trust. */
export function judgeVision(s: GameState): { trust: number; lines: string[] } {
  const v = visionOf(s);
  const us = s.clubs[s.userClubId];
  const table = us.league ? leagueTableOf(s, us.league) : [];
  const pos = table.findIndex((r) => r.clubId === us.id) + 1;
  let trust = 0;
  const lines: string[] = [];
  for (const g of v.goals) {
    if (g.status === 'met' && g.kind === 'league') continue;
    if (g.kind === 'league') {
      const done = pos > 0 && pos <= (g.pos ?? 1);
      g.status = done ? 'met' : s.year >= (g.by ?? s.year) ? 'failed' : pos > 0 && pos <= (g.pos ?? 1) + 3 ? 'on track' : 'behind';
      g.last = pos ? `finished ${ord(pos)}` : 'no league';
    } else if (g.kind === 'attacking') {
      const goals = table.map((r) => r.gf).sort((a, b) => b - a);
      const mine = table.find((r) => r.clubId === us.id)?.gf ?? 0;
      const rank = goals.indexOf(mine) + 1;
      g.status = rank > 0 && rank <= Math.max(3, Math.ceil(table.length / 4)) ? 'met' : 'behind';
      g.last = `${mine} league goals, ${rank ? ord(rank) : '–'} in the league`;
    } else if (g.kind === 'youth') {
      const kids = squadOf(s, us.id).filter((p) => p.age <= 21 && p.current.apps >= 10).length;
      g.status = kids >= 2 ? 'met' : 'behind';
      g.last = `${kids} young player${kids === 1 ? '' : 's'} with ten games or more`;
    } else if (g.kind === 'financial') {
      const result = incomeExcludingOwnerFunds(s.ledger.income) - Object.values(s.ledger.expenses).reduce((sum, value) => sum + (value ?? 0), 0);
      const strict = us.ownership?.strategy === 'cost';
      const met = us.balance >= 0 && !inAdministration(us) && (!strict || result >= 0);
      g.status = met ? 'met' : 'behind';
      g.last = `Cash balance ${Math.round(us.balance / 1e5) / 10}M EUR; result before owner financing and season-end prizes ${Math.round(result / 1e5) / 10}M EUR`;
    } else if (g.kind === 'wages') {
      const bill = wageBill(s);
      g.status = bill <= us.wageBudget * 1.02 ? 'met' : 'behind';
      g.last = `wage bill ${Math.round(bill / 1000)}k a week against a budget of ${Math.round(us.wageBudget / 1000)}k`;
    }
    const d = g.status === 'met' ? 4 : g.status === 'on track' ? 1 : g.status === 'behind' ? -3 : -8;
    trust += d;
    lines.push(`${g.text}: ${g.status}${g.last ? ` (${g.last})` : ''}.`);
  }
  return { trust, lines };
}

/** After judging: a fresh vision when the league objective is settled (met or failed). */
export function renewVisionIfDone(s: GameState) {
  const v = visionOf(s);
  const league = v.goals.find((g) => g.kind === 'league');
  if (league && (league.status === 'met' || league.status === 'failed')) { s.vision = makeVision(s, s.userClubId, v.owners, league.status === 'met' ? 1 : 0, s.year + 1); return true; }
  return false;
}

/* ---------- requests to the board ---------- */
export type BoardRequest = 'transfer' | 'wages' | 'youth';
export const REQUESTS: Array<{ id: BoardRequest; label: string; desc: string }> = [
  { id: 'transfer', label: 'More transfer funds', desc: 'A quarter more to spend this season.' },
  { id: 'wages', label: 'A bigger wage budget', desc: 'A tenth more for wages.' },
  { id: 'youth', label: 'Invest in the academy', desc: 'The board pays for better youth facilities.' },
];

/** Once a season. The board says yes when it trusts you and the club can afford it. */
export function askBoard(s: GameState, req: BoardRequest, trust: number): { ok: boolean; text: string } {
  const v = visionOf(s);
  const c = s.clubs[s.userClubId];
  if (v.asked === s.year) return { ok: false, text: 'You have already been to the board this season.' };
  v.asked = s.year;
  if (inAdministration(c)) return { ok: false, text: 'Financial administration prevents additional board spending.' };
  if (c.ownership?.strategy === 'cost' && req !== 'youth') return { ok: false, text: 'The owners are prioritising financial recovery over budget increases.' };
  if (trust < 60) return { ok: false, text: 'The board wants to see results before it gives you more.' };
  if (req === 'transfer') {
    if (c.balance < c.transferBudget * 0.5) return { ok: false, text: 'The board says the club can\'t afford it: the bank balance is too low.' };
    const add = Math.round(c.transferBudget * 0.25 / 100_000) * 100_000;
    c.transferBudget += add;
    return { ok: true, text: `The board agrees: ${Math.round(add / 1e5) / 10}M more to spend this season.` };
  }
  if (req === 'wages') {
    if (c.balance < 0) return { ok: false, text: 'With the club in debt, the board won\'t raise the wage budget.' };
    const add = Math.round(c.wageBudget * 0.1 / 1000) * 1000;
    c.wageBudget += add;
    return { ok: true, text: `The board agrees: the wage budget goes up by ${Math.round(add / 1000)}k a week.` };
  }
  const f = facilitiesOf(s, c.id);
  if (f.youth >= MAX_LEVEL) return { ok: false, text: 'The academy facilities are already the best there are.' };
  if (trust < 70) return { ok: false, text: 'The board is not ready to invest in the academy yet.' };
  c.facilities = { ...f, youth: f.youth + 1 };
  return { ok: true, text: `The board agrees to invest: the youth facilities go up to level ${f.youth + 1}.` };
}

/* ---------- takeovers ---------- */
/** At the end of a season, now and then: new owners. Ambitious ones bring money and higher targets;
    cost-cutters bring less money and a focus on wages. Returns the news, if any. */
export function maybeTakeover(s: GameState, rng: Rng, force?: 'ambitious' | 'cost'): string[] | null {
  return takeoverClub(s, s.userClubId, rng, force);
}

/** Shared acquisition rules; only a human club may update its own board context. */
export function takeoverClub(s: GameState, clubId: string, rng: Rng, force?: 'ambitious' | 'cost'): string[] | null {
  const c = s.clubs[clubId];
  if (!c?.league || (isHuman(s, clubId) && clubId !== s.userClubId)) return null;
  const human = clubId === s.userClubId;
  // Member-owned clubs are not ordinary acquisition targets.
  if (protectedOwnership(ownershipOf(c).kind) || c.ownership?.takeoverYear === s.year) return null;
  const chance = c.reputation >= 85 ? 0.02 : 0.05;
  if (!force && !rng.chance(chance)) return null;
  const ambitious = force ? force === 'ambitious' : rng.chance(0.6);
  const options: Array<{ name: string; kind: OwnershipKind }> = ambitious
    ? [{ name: 'an investment group', kind: 'investment' }, { name: 'a consortium of local businessmen', kind: 'consortium' }, { name: 'an overseas investor', kind: 'private' }]
    : [{ name: 'a private equity firm', kind: 'investment' }, { name: 'a local consortium', kind: 'consortium' }];
  const equity = clubValuation(s, c.id).equity;
  const eligible = options.map(owner => ({ owner, offer: acquisitionOffer(owner.kind, c.reputation, equity, ambitious) })).filter(x => x.offer !== null);
  if (!eligible.length) return null;
  const { owner, offer } = rng.pick(eligible);
  c.ownership = { ...offer!, takeoverYear: s.year };
  const purchase = `The purchase price was ${Math.round(c.ownership.acquisitionPrice! / 1e5) / 10}M EUR, paid to the previous owners, not into club cash.`;
  const restricted = inAdministration(c);
  if (ambitious) {
    const before = c.balance;
    const amount = contributeOwnerFunds(c, Math.floor(c.ownership.available * 0.6));
    if (human) {
      s.ledger.income.ownerInvestment = (s.ledger.income.ownerInvestment ?? 0) + amount;
      if (amount) s.ledger.balanceHistory.push(c.balance);
    }
    // Only fresh cash remaining after the overdraft can increase spending.
    const fresh = Math.max(0, c.balance) - Math.max(0, before);
    const extra = Math.min(Math.floor(fresh * 0.4), Math.max(0, c.balance - c.transferBudget));
    c.transferBudget = restricted || c.balance < 0 ? 0 : c.transferBudget + extra;
    if (!restricted && c.balance > 0) c.wageBudget += Math.min(Math.round(c.wageBudget * 0.1), Math.floor(fresh * 0.2 / 52));
    c.ownership.strategy = 'ambitious';
    if (human) s.vision = makeVision(s, c.id, `New owners: ${owner.name} (ambitious)`, 1, s.year + 1);
    return [`The club has been taken over by ${owner.name}. They want success, and fast.`,
      purchase,
      `The new owners contributed ${Math.round(amount / 1e5) / 10}M from their own funding capacity. Existing club debt remains payable.`,
      restricted ? 'Financial administration restrictions remain in force.' : human && s.vision ? `New targets: ${s.vision.goals[0].text.toLowerCase()}.` : 'The new owners have increased investment in the club.'];
  }
  c.transferBudget = restricted || c.balance < 0 ? 0 : Math.round(c.transferBudget * 0.7);
  c.wageBudget = Math.round(c.wageBudget * 0.95);
  c.ownership.strategy = 'cost';
  if (human) s.vision = makeVision(s, c.id, `New owners: ${owner.name} (cost-cutting)`, 0, s.year + 1);
  return [`The club has been taken over by ${owner.name}. They want the books balanced.`, purchase, 'The transfer budget is cut by almost a third and the wage bill is under scrutiny.'];
}

const ord = (n: number) => { const x = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (x[(v - 20) % 10] || x[v] || x[0]); };

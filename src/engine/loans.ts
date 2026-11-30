import { pName } from './namesakes';
import { isHuman } from './humans';
import { signingBlocked } from './rules';
import { isParent } from './affiliates';
/* Loans: send young or fringe players out to play (the borrowing club pays the wages), or borrow other
   clubs' fringe players. Loans run to the end of the season; a window must be open to start or recall one. */
import { leagueDef } from './competitions';
import { noteJoined, squadOf } from './index';
import { ROLE } from './match';
import { windowOpen } from './transfers';
import { dateOf } from './windows';
import { seasonLabel, type GameState, type InboxMessage, type Player, type Squad } from './types';
import { recordTransfer } from './records';

export interface Loan { from: string; until: number; squad: Squad; /** Where he stood when the loan began (for reports). */ at?: LoanStart; /** An obligation to buy: at the end the move becomes permanent. */ obligation?: boolean }
export interface LoanStart { date: string; apps: number; goals: number; assists: number; ratingSum: number; ability: number }

/** First-team rank a player would have at a club (1 = its best player). */
function rankAt(s: GameState, p: Player, clubId: string) {
  return 1 + squadOf(s, clubId).filter((x) => x.squad === 'First team' && x.id !== p.id && x.ability > p.ability).length;
}

/** Rank among a club's first-teamers in the same role (goalkeeper, defence, midfield, attack), and how many of that role start in a 4-3-3. */
const STARTERS: Record<string, number> = { gk: 1, def: 4, mid: 3, att: 3 };
function roleRank(s: GameState, p: Player, clubId: string) {
  const r = ROLE[p.pos];
  const rank = 1 + squadOf(s, clubId).filter((x) => x.squad === 'First team' && x.id !== p.id && ROLE[x.pos] === r && x.ability > p.ability).length;
  return { rank, starters: STARTERS[r] };
}

function message(s: GameState, m: Pick<InboxMessage, 'subject' | 'body'> & { playerId?: string }) {
  s.inbox.unshift({ id: `m${s.nextId++}`, category: 'transfers', from: 'Director of football', date: s.calendar[Math.min(s.matchday, s.calendar.length) - 1]?.date ?? '', unread: true, ...m });
  if (s.inbox.length > 80) s.inbox.length = 80;
}

/** Clubs that would take one of your players on loan and play him, best first (league level, then playing time). */
export function loanDestinations(s: GameState, p: Player) {
  const home = s.clubs[s.userClubId];
  // your feeder clubs always take him, to develop
  const feeders = (s.affiliates ?? []).filter((a) => a.kind === 'feeder' && s.clubs[a.clubId]).map((a) => ({ clubId: a.clubId, role: 'Development loan (feeder club)', country: s.clubs[a.clubId].country }));
  const tierOf = (id: string) => leagueDef(s, s.clubs[id].league)?.tier ?? 9;
  const others = Object.values(s.clubs)
    .filter((c) => c.league && c.id !== home.id && c.reputation <= home.reputation)
    .map((c) => ({ clubId: c.id, ...roleRank(s, p, c.id), tier: tierOf(c.id), rep: c.reputation }))
    // only clubs where he'd start in his position, the strongest first
    .filter((o) => o.rank <= o.starters)
    .sort((a, b) => b.rep - a.rep || a.rank - b.rank)
    .filter((o) => !feeders.some((f) => f.clubId === o.clubId))
    .slice(0, 6)
    .map((o) => ({ clubId: o.clubId, role: o.rank === 1 ? 'Key player' : 'Regular starter', country: s.clubs[o.clubId].country }));
  return [...feeders, ...others];
}

export function canLoanOut(s: GameState, p: Player): string | null {
  if (p.clubId !== s.userClubId || p.loan) return 'Only your own players can be loaned out.';
  if (!windowOpen(s)) return 'Loans can only be agreed while a transfer window is open.';
  if (p.age > 30) return 'Clubs only borrow players aged 30 or under.';
  return null;
}

export function loanOut(s: GameState, playerId: string, clubId: string): string | null {
  const p = s.players[playerId];
  const err = p ? canLoanOut(s, p) : 'Player not found.';
  if (err) return err;
  if (!loanDestinations(s, p).some((d) => d.clubId === clubId)) return `${s.clubs[clubId]?.name ?? 'That club'} doesn't want him.`;
  p.loan = { from: s.userClubId, until: s.year, squad: p.squad, at: startOf(s, p) };
  p.clubId = clubId; p.squad = 'First team'; p.captain = false;
  noteJoined(s, p);
  s.lineup = s.lineup.filter((id) => id !== p.id);
  s.transferListed = s.transferListed.filter((id) => id !== p.id);
  message(s, { subject: `${pName(p)} joins ${s.clubs[clubId].name} on loan`, body: [`${pName(p)} will spend the rest of the season at ${s.clubs[clubId].name}, who pay his wages. He returns in the summer.`], playerId: p.id });
  return null;
}

/** Brings a player back early (window open). */
export function recall(s: GameState, playerId: string): string | null {
  const p = s.players[playerId];
  if (!p?.loan || p.loan.from !== s.userClubId) return 'He is not on loan from your club.';
  if (!windowOpen(s)) return 'Loans can only be ended while a transfer window is open.';
  endLoan(s, p);
  message(s, { subject: `${pName(p)} recalled`, body: [`${pName(p)} is back from his loan.`], playerId: p.id });
  return null;
}

/** Would the owning club lend this player to you? */
export function loanInVerdict(s: GameState, p: Player): { ok: boolean; reason: string } {
  { const b = signingBlocked(s, p.age); if (b) return { ok: false, reason: b }; }
  if (p.clubId === s.userClubId) return { ok: false, reason: 'He is already your player.' };
  if (isHuman(s, p.clubId)) return { ok: false, reason: 'He plays for the other manager: make your offer to them from his profile.' };
  if (p.loan) return { ok: false, reason: `He is already on loan at ${s.clubs[p.clubId]?.name}.` };
  if (!s.clubs[p.clubId]?.league) return { ok: false, reason: 'Free agents sign contracts, not loans.' };
  if (!windowOpen(s)) return { ok: false, reason: 'Loans can only be agreed while a transfer window is open.' };
  if (isParent(s, p.clubId) && p.age <= 23) return { ok: true, reason: `${s.clubs[p.clubId].name}, your parent club, are happy for their prospect to play with you.` };
  const there = rankAt(s, p, p.clubId), here = rankAt(s, p, s.userClubId);
  if (there <= 11 && !(p.age <= 21 && there > 6)) return { ok: false, reason: `${s.clubs[p.clubId].name} need him in their team.` };
  if (here > 14) return { ok: false, reason: `He wouldn't get games at ${s.clubs[s.userClubId].name}, so his club says no.` };
  if (s.clubs[p.clubId].reputation < s.clubs[s.userClubId].reputation - 25) return { ok: false, reason: `${s.clubs[p.clubId].name} would rather sell him than lend him.` };
  return { ok: true, reason: `${s.clubs[p.clubId].name} are happy for him to play regularly with you.` };
}

export function loanIn(s: GameState, playerId: string): string | null {
  const p = s.players[playerId];
  if (!p) return 'Player not found.';
  const v = loanInVerdict(s, p);
  if (!v.ok) return v.reason;
  const from = p.clubId;
  p.loan = { from, until: s.year, squad: p.squad, at: startOf(s, p) };
  p.clubId = s.userClubId; p.squad = 'First team'; p.captain = false; p.morale = 'high';
  noteJoined(s, p);
  s.shortlist = s.shortlist.filter((id) => id !== p.id);
  message(s, { subject: `${pName(p)} joins on loan`, body: [`${pName(p)} (${p.pos}, ${p.age}) joins on loan from ${s.clubs[from].name} until the end of the season. We pay his wages.`], playerId: p.id });
  return null;
}

/** Moves a player to your club on loan, without asking his club (a deal already agreed, e.g. with the other manager). */
export function takeOnLoan(s: GameState, p: Player) {
  const from = p.clubId;
  p.loan = { from, until: s.year, squad: p.squad, at: startOf(s, p) };
  p.clubId = s.userClubId; p.squad = 'First team'; p.captain = false; p.morale = 'high';
  noteJoined(s, p);
  s.shortlist = s.shortlist.filter((id) => id !== p.id);
}

function endLoan(s: GameState, p: Player) {
  const l = p.loan!;
  if (p.clubId === s.userClubId) s.lineup = s.lineup.filter((id) => id !== p.id);
  p.clubId = l.from; p.squad = l.squad; p.loan = undefined;
  noteJoined(s, p);
}

/** Season end: loans run out and players go back to their clubs. */
export function returnLoans(s: GameState) {
  for (const p of Object.values(s.players)) {
    if (!p.loan || p.loan.until > s.year || !s.clubs[p.loan.from]) continue;
    if (p.loan.obligation) makePermanent(s, p); else endLoan(s, p);
  }
}
/** A loan with an obligation to buy: he stays for good, on a new contract. */
function makePermanent(s: GameState, p: Player) {
  const from = s.clubs[p.loan!.from], to = s.clubs[p.clubId];
  p.loan = undefined; p.joined = s.year + 1; p.contractEnd = Math.max(p.contractEnd, s.year + 4);
  recordTransfer(s, p.name, from.name, to.name, p.value, seasonLabel(s.year + 1), { playerId: p.id, fromId: from.id, toId: to.id });
  if (isHuman(s, from.id) || isHuman(s, to.id)) message(s, { playerId: p.id, subject: `${pName(p)} joins ${to.name} permanently`, body: [`${pName(p)}'s loan at ${to.name} included an obligation to buy: the move from ${from.name} is now permanent.`] });
}

/** Your players out on loan. */
export const loanedOut = (s: GameState) => Object.values(s.players).filter((p) => p.loan?.from === s.userClubId);

const startOf = (s: GameState, p: Player): LoanStart => ({ date: dateOf(s), apps: p.current.apps, goals: p.current.goals, assists: p.current.assists, ratingSum: p.current.ratingSum, ability: p.ability });

export interface LoanReport { playerId: string; clubId: string; apps: number; games: number; share: number; goals: number; assists: number; rating?: number; abilityChange?: number; months: number; verdict: 'First choice' | 'In and out' | 'Barely playing' | 'Not played yet'; suggestRecall: boolean }

/** How a loanee is getting on since the loan began. Old saves (no start record) count from the season's start. */
export function loanReport(s: GameState, p: Player): LoanReport {
  const at = p.loan?.at ?? { date: s.calendar[0]?.date ?? '', apps: 0, goals: 0, assists: 0, ratingSum: 0, ability: NaN };
  const games = s.fixtures.filter((f) => f.result && f.date >= at.date && (f.homeId === p.clubId || f.awayId === p.clubId)).length;
  const apps = Math.max(0, p.current.apps - at.apps);
  const share = games ? Math.min(1, apps / games) : 0;
  const months = Math.max(0, Math.floor((Date.parse(dateOf(s)) - Date.parse(at.date)) / (30.4 * 86_400_000)));
  const verdict = !games ? 'Not played yet' : share >= 0.7 ? 'First choice' : share >= 0.35 ? 'In and out' : 'Barely playing';
  return {
    playerId: p.id, clubId: p.clubId, apps, games, share, goals: p.current.goals - at.goals, assists: p.current.assists - at.assists,
    rating: apps ? Math.round(((p.current.ratingSum - at.ratingSum) / apps) * 10) / 10 : undefined,
    abilityChange: Number.isFinite(at.ability) ? p.ability - at.ability : undefined,
    months, verdict, suggestRecall: months >= 2 && games >= 4 && share < 0.3,
  };
}

/** The first of each month in season: one report on everyone you have out on loan. */
export function monthlyLoanReports(s: GameState) {
  const out = loanedOut(s);
  if (!out.length) return;
  const lines = out.map((p) => {
    const r = loanReport(s, p);
    const club = s.clubs[p.clubId]?.name ?? 'his club';
    const stats = r.games ? `${r.apps} of ${r.games} games${r.goals || r.assists ? ` (${[r.goals ? `${r.goals} ${r.goals === 1 ? 'goal' : 'goals'}` : '', r.assists ? `${r.assists} ${r.assists === 1 ? 'assist' : 'assists'}` : ''].filter(Boolean).join(', ')})` : ''}${r.rating ? `, average rating ${r.rating.toFixed(1)}` : ''}` : 'no games yet';
    const dev = r.abilityChange ? `; he has ${r.abilityChange > 0 ? 'improved' : 'gone backwards'} since joining` : '';
    return `${pName(p)} at ${club}: ${r.verdict.toLowerCase()}, ${stats}${dev}.${r.suggestRecall ? ' He isn\'t getting games: consider recalling him when the window is open.' : ''}`;
  });
  s.inbox.unshift({ id: `m${s.nextId++}`, category: 'transfers', from: 'Loans manager', date: s.calendar[Math.min(s.matchday, s.calendar.length) - 1]?.date ?? '', unread: true,
    subject: `Loan report: ${out.length} ${out.length === 1 ? 'player' : 'players'} out on loan`, body: lines, link: { screen: 'squad', id: 'Loans', label: 'See loans' } });
  if (s.inbox.length > 80) s.inbox.length = 80;
}

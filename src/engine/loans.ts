import { borrowerWage, LOAN_WAGE_SHARES } from './loan-wages';
import { canExtendAILoan } from './ai-loans';
import { primaryRegistrationWindow } from './season-profiles';
import { contractSeasonYear, newContractEnd } from './contract-years';
import { derbyName } from './rivalries';
import { inAdministration } from './distress';
import { pName } from './namesakes';
import { isHuman } from './humans';
import { signingBlocked } from './rules';
import { isParent } from './affiliates';
/* Loans: send young or fringe players out to play (the borrowing club pays the wages), or borrow other
   clubs' fringe players. Loans run to the end of the season; a window must be open to start or recall one. */
import { leagueDef } from './competitions';
import { noteJoined, squadOf, wageBillOf } from './index';
import { ROLE } from './match';
import { windowOpen } from './transfers';
import { dateOf, windowsFor } from './windows';
import { seasonLabel, type GameState, type InboxMessage, type Player, type Squad } from './types';
import { recordTransfer } from './records';

export interface Loan { /** Percentage of contractual wages funded by the borrower. */ borrowerWagePercent?: number; /** AI international loan: parent domestic year at agreement. */ international?: { parentYear: number }; /** Number of negotiated extra domestic campaigns. */ extensions?: number; /** Optional observed competitive opportunities for AI development loans. */ monitor?: import('./ai-loan-monitor').AILoanMonitor; from: string; until: number; squad: Squad; /** Where he stood when the loan began (for reports). */ at?: LoanStart;
  /** An obligation to buy: at the end the move becomes permanent, unconditionally (true) or if a target is met. */ obligation?: boolean | LoanTarget;
  /** An option to buy at the end, for this fee (the borrowing club decides). */ option?: { fee: number } }
/** What turns a conditional obligation into a permanent move: appearances on loan, a share of the club's games, the club staying up. */
export interface LoanTarget { apps?: number; share?: number; staysUp?: boolean }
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
  const feeders = (s.affiliates ?? []).filter((a) => a.kind === 'feeder' && !derbyName(s, home.id, a.clubId) && s.clubs[a.clubId] && !inAdministration(s.clubs[a.clubId])).map((a) => ({ clubId: a.clubId, role: 'Development loan (feeder club)', country: s.clubs[a.clubId].country }));
  const tierOf = (id: string) => leagueDef(s, s.clubs[id].league)?.tier ?? 9;
  const others = Object.values(s.clubs)
    .filter((c) => c.league && !inAdministration(c) && c.id !== home.id && !derbyName(s, home.id, c.id) && c.reputation <= home.reputation)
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

function contributionError(s: GameState,p: Player,borrowerId: string,share: number): string | null {
  if (!s.experimentalIndependentRollover) return share === 100 ? null : 'Wage sharing requires an independent career.';
  if (!LOAN_WAGE_SHARES.some(n => n === share)) return 'Choose a valid wage contribution.';
  const borrower = s.clubs[borrowerId];
  if (!borrower || wageBillOf(s,borrowerId) + borrowerWage(p.wage,share) > borrower.wageBudget) return 'The borrowing club cannot afford this wage contribution.';
  return null;
}

export function loanOut(s: GameState, playerId: string, clubId: string, share = 100): string | null {
  const p = s.players[playerId];
  const err = p ? canLoanOut(s, p) : 'Player not found.';
  if (err) return err;
  if (derbyName(s, s.userClubId, clubId)) return 'The club will not agree to a loan with a rival.';
  if (!loanDestinations(s, p).some((d) => d.clubId === clubId)) return `${s.clubs[clubId]?.name ?? 'That club'} doesn't want him.`;
  if (s.experimentalIndependentRollover && isHuman(s,clubId)) return 'Agree the loan with the other manager first.';
  const wageError = contributionError(s,p,clubId,share);
  if (wageError) return wageError;
  p.loan = { from: s.userClubId, until: contractSeasonYear(s, clubId), squad: p.squad, at: startOf(s, p), ...(share !== 100 ? { borrowerWagePercent:share } : {}) };
  p.clubId = clubId; p.squad = 'First team'; p.captain = false;
  noteJoined(s, p, s.userClubId);
  s.lineup = s.lineup.filter((id) => id !== p.id);
  s.transferListed = s.transferListed.filter((id) => id !== p.id);
  message(s, { subject: `${pName(p)} joins ${s.clubs[clubId].name} on loan`, body: [share === 100 ? `${pName(p)} will spend the rest of the season at ${s.clubs[clubId].name}, who pay his wages. He returns in the summer.` : `${pName(p)} will spend the rest of the season at ${s.clubs[clubId].name}.`, ...(share !== 100 ? [`Borrowing club wage contribution: ${share}%.`] : [])], playerId: p.id });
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
export function loanInVerdict(s: GameState, p: Player, share = 100): { ok: boolean; reason: string } {
  { const b = signingBlocked(s, p.age); if (b) return { ok: false, reason: b }; }
  if (p.clubId === s.userClubId) return { ok: false, reason: 'He is already your player.' };
  if (derbyName(s, p.clubId, s.userClubId)) return { ok: false, reason: 'The club will not loan players to a rival.' };
  if (isHuman(s, p.clubId)) return { ok: false, reason: 'He plays for the other manager: make your offer to them from his profile.' };
  if (p.loan) return { ok: false, reason: `He is already on loan at ${s.clubs[p.clubId]?.name}.` };
  if (!s.clubs[p.clubId]?.league) return { ok: false, reason: 'Free agents sign contracts, not loans.' };
  if (!windowOpen(s)) return { ok: false, reason: 'Loans can only be agreed while a transfer window is open.' };
  const wageError = contributionError(s,p,s.userClubId,share);
  if (wageError) return { ok:false, reason:wageError };
  const parent = s.clubs[p.clubId];
  const minimum = inAdministration(parent) || parent.balance < 0 ? 100 : p.age <= 21 ? 50 : 80;
  if (share < minimum) return { ok:false, reason:'The parent club wants a higher wage contribution.' };
  if (isParent(s, p.clubId) && p.age <= 23) return { ok: true, reason: `${s.clubs[p.clubId].name}, your parent club, are happy for their prospect to play with you.` };
  const there = rankAt(s, p, p.clubId), here = rankAt(s, p, s.userClubId);
  if (there <= 11 && !(p.age <= 21 && there > 6)) return { ok: false, reason: `${s.clubs[p.clubId].name} need him in their team.` };
  if (here > 14) return { ok: false, reason: `He wouldn't get games at ${s.clubs[s.userClubId].name}, so his club says no.` };
  if (s.clubs[p.clubId].reputation < s.clubs[s.userClubId].reputation - 25) return { ok: false, reason: `${s.clubs[p.clubId].name} would rather sell him than lend him.` };
  return { ok: true, reason: `${s.clubs[p.clubId].name} are happy for him to play regularly with you.` };
}

export function loanIn(s: GameState, playerId: string, share = 100): string | null {
  const p = s.players[playerId];
  if (!p) return 'Player not found.';
  const v = loanInVerdict(s, p,share);
  if (!v.ok) return v.reason;
  const from = p.clubId;
  p.loan = { from, until: contractSeasonYear(s, s.userClubId), squad: p.squad, at: startOf(s, p), ...(share !== 100 ? { borrowerWagePercent:share } : {}) };
  p.clubId = s.userClubId; p.squad = 'First team'; p.captain = false; p.morale = 'high';
  noteJoined(s, p, from);
  s.shortlist = s.shortlist.filter((id) => id !== p.id);
  message(s, { subject: `${pName(p)} joins on loan`, body: [share === 100 ? `${pName(p)} (${p.pos}, ${p.age}) joins on loan from ${s.clubs[from].name} until the end of the season. We pay his wages.` : `${pName(p)} (${p.pos}, ${p.age}) joins on loan from ${s.clubs[from].name} until the end of the season.`, ...(share !== 100 ? [`Borrowing club wage contribution: ${share}%.`] : [])], playerId: p.id });
  return null;
}

/** Common settlement for a previously validated loan, without touching
 * a human manager's inbox or shortlist. */
export function moveOnLoan(s: GameState, p: Player, borrowerId: string) {
  const from = p.clubId;
  p.loan = { from, until: contractSeasonYear(s, borrowerId), squad: p.squad, at: startOf(s, p) };
  p.clubId = borrowerId; p.squad = 'First team'; p.captain = false; p.morale = 'high';
  noteJoined(s, p, from);
}

/** Moves a player to your club on loan, without asking his club (a deal already agreed, e.g. with the other manager). */
export function takeOnLoan(s: GameState, p: Player) {
  moveOnLoan(s, p, s.userClubId);
  s.shortlist = s.shortlist.filter((id) => id !== p.id);
}

export function endLoan(s: GameState, p: Player) {
  const l = p.loan!;
  if (p.clubId === s.userClubId) s.lineup = s.lineup.filter((id) => id !== p.id);
  const borrower = p.clubId;
  p.clubId = l.from; p.squad = l.squad; p.loan = undefined;
  noteJoined(s, p, borrower, true);
}

/** How a loan went, at the season's end (this season's line is already in his career). */
function seasonOnLoan(s: GameState, p: Player) {
  const league = s.clubs[p.clubId]?.league;
  if (league && s.independentDomesticSeasons?.[league]) {
    const report = loanReport(s, p);
    return { apps: report.apps, share: report.share, rating: report.rating };
  }
  const at = p.loan?.at;
  const line = p.career[0];
  const apps = Math.max(0, (line?.apps ?? 0) - (at?.apps ?? 0));
  const games = s.fixtures.filter((f) => f.result && (!at || f.date >= at.date) && (f.homeId === p.clubId || f.awayId === p.clubId)).length;
  return { apps, share: games ? Math.min(1, apps / games) : 0, rating: line?.rating };
}

/** Is a conditional obligation's target met? */
export function targetMet(s: GameState, p: Player, t: LoanTarget, relegated: (clubId: string) => boolean) {
  const r = seasonOnLoan(s, p);
  if (t.apps !== undefined && r.apps < t.apps) return false;
  if (t.share !== undefined && r.share < t.share) return false;
  if (t.staysUp && relegated(p.clubId)) return false;
  return true;
}

/** Would the borrowing club take up its option? A good season at a fair price, and money to pay it. */
export function wantsOption(s: GameState, p: Player, fee: number) {
  const r = seasonOnLoan(s, p), club = s.clubs[p.clubId];
  const played = r.share >= 0.45 && (r.rating ?? 6.5) >= 6.6;
  const fair = fee <= p.value * 1.35;
  return !inAdministration(club) && played && fair && p.age <= 31 && club.balance >= fee * 0.4;
}

/** Season end: loans run out and players go back to their clubs, unless an obligation (met) or a taken option keeps them. */
export function returnLoans(s: GameState, relegated: (clubId: string) => boolean = () => false, country?: string) {
  for (const p of Object.values(s.players)) {
    const l = p.loan;
    if (!l || !s.clubs[l.from]) continue;
    const club = s.clubs[p.clubId];
    const record = club?.league ? s.independentDomesticSeasons?.[club.league] : undefined;
    // Exceptional safety net: a delayed foreign borrower may outlast the
    // owner's contract. Return the registered player before the owner's
    // expiry pass so the contract cannot silently remain active abroad.
    const parent = s.clubs[l.from];
    const parentRecord = parent.league ? s.independentDomesticSeasons?.[parent.league] : undefined;
    if (l.international && country !== undefined && parent.country === country && club?.country !== country &&
        parentRecord && parentRecord.finalizedYear === parentRecord.year && p.contractEnd <= parentRecord.year) {
      endLoan(s, p);
      continue;
    }
    if (country !== undefined && (club?.country !== country || !record || record.finalizedYear !== record.year)) continue;
    if (country === undefined && record) continue;
    if (l.until > (record?.year ?? s.year)) continue;
    const borrower = p.clubId, from = l.from;
    if (country !== undefined && record && canExtendAILoan(s, p, record.year)) {
      l.until = record.year + 1;
      l.extensions = (l.extensions ?? 0) + 1;
      l.at = startOf(s, p);
      l.monitor = { matches: [] };
      continue;
    }
    if (l.obligation === true || (l.obligation && targetMet(s, p, l.obligation, relegated))) { makePermanent(s, p, l.obligation === true ? 'obligation' : 'target', l.option?.fee); continue; }
    if (l.option && isHuman(s, borrower)) { offerOption(s, p, l.option.fee, l.obligation ? 'missed' : undefined); endLoan(s, p); continue; }
    if (l.option && !isHuman(s, borrower) && wantsOption(s, p, l.option.fee)) { makePermanent(s, p, 'option', l.option.fee); continue; }
    if (l.obligation && (isHuman(s, from) || isHuman(s, borrower))) message(s, { playerId: p.id, subject: `${pName(p)} returns to ${s.clubs[from].name}`, body: [`${pName(p)}'s loan at ${s.clubs[borrower].name} had an obligation to buy if he met his target, and he didn't: he goes back to ${s.clubs[from].name}.`] });
    else if (l.option && isHuman(s, from)) message(s, { playerId: p.id, subject: `${pName(p)} returns to ${s.clubs[from].name}`, body: [`${s.clubs[borrower].name} did not take up their option to buy ${pName(p)}: he is back with us.`] });
    endLoan(s, p);
  }
}
/** The move becomes permanent: an obligation, a target met, or an option taken. The fee goes to his club. */
function makePermanent(s: GameState, p: Player, why: 'obligation' | 'target' | 'option', fee?: number) {
  const from = s.clubs[p.loan!.from], to = s.clubs[p.clubId];
  const paid = fee ?? p.value;
  const record = to.league ? s.independentDomesticSeasons?.[to.league] : undefined;
  p.loan = undefined; p.joined = record ? record.year + 1 : s.year + 1;
  p.contractEnd = record ? newContractEnd(s, to.id, 4) : Math.max(p.contractEnd, s.year + 4);
  to.balance -= paid; from.balance += paid;
  recordTransfer(s, p.name, from.name, to.name, paid, seasonLabel(p.joined), { playerId: p.id, fromId: from.id, toId: to.id });
  if (!isHuman(s, from.id) && !isHuman(s, to.id)) return;
  const line = why === 'option' ? `${to.name} took up their option to buy ${pName(p)} from ${from.name}: the move is now permanent.`
    : why === 'target' ? `${pName(p)} met the target in his loan at ${to.name}, so the obligation to buy applies: the move from ${from.name} is now permanent.`
    : `${pName(p)}'s loan at ${to.name} included an obligation to buy: the move from ${from.name} is now permanent.`;
  message(s, { playerId: p.id, subject: `${pName(p)} joins ${to.name} permanently`, body: [line] });
}

/** You borrowed him with an option to buy: he goes back for now, and you can buy him for the agreed fee until the summer window shuts. */
function offerOption(s: GameState, p: Player, fee: number, missed?: 'missed') {
  const from = s.clubs[p.loan!.from];
  const borrower = s.clubs[p.clubId];
  const record = borrower.league ? s.independentDomesticSeasons?.[borrower.league] : undefined;
  const year = record ? record.year + 1 : s.year + 1;
  const deadline = record ? primaryRegistrationWindow(borrower.country, year).to : undefined;
  (s.loanOptions ??= []).push({ playerId: p.id, fromId: from.id, fee, year, ...(deadline ? { deadline, borrowerId: borrower.id } : {}) });
  s.inbox.unshift({ id: `m${s.nextId++}`, category: 'transfers', from: 'Director of football', date: s.calendar[Math.min(s.matchday, s.calendar.length) - 1]?.date ?? '', unread: true, playerId: p.id,
    subject: `Option to buy ${pName(p)}`,
    body: [missed ? `${pName(p)} didn't meet the target that would have made his move permanent, but we can still buy him.` : `${pName(p)}'s loan is over and he goes back to ${from.name}.`,
      `His loan included an option to buy him for ${Math.round(fee / 1e5) / 10}M. ${deadline ? `It stays open through ${deadline}.` : 'It stays open until the summer window shuts.'}`],
    choice: { kind: 'option', question: p.id, options: [`Buy him for ${Math.round(fee / 1e5) / 10}M`, 'Let him go'] } });
}

/** Takes up (or declines) your option to buy a player who was on loan with you. */
export function answerOption(s: GameState, playerId: string, buy: boolean): string {
  const opt = (s.loanOptions ?? []).find((o) => o.playerId === playerId);
  s.loanOptions = (s.loanOptions ?? []).filter((o) => o !== opt);
  const p = s.players[playerId];
  if (!opt || !p || (opt.deadline && (dateOf(s) > opt.deadline || opt.borrowerId !== s.userClubId))) return 'The option has lapsed.';
  if (!buy) return `${pName(p)} stays at ${s.clubs[p.clubId]?.name ?? 'his club'}.`;
  { const b = signingBlocked(s, p.age); if (b) return b; }
  if (p.clubId !== opt.fromId) return `${pName(p)} has moved on, so the option has lapsed.`;
  const club = s.clubs[s.userClubId];
  if (club.balance < opt.fee) return `We can't afford the ${Math.round(opt.fee / 1e5) / 10}M fee, so the option has lapsed.`;
  const from = s.clubs[opt.fromId];
  club.balance -= opt.fee; club.transferBudget -= opt.fee; from.balance += opt.fee;
  if (s.ledger) s.ledger.expenses.transfers += opt.fee;
  recordTransfer(s, p.name, from.name, club.name, opt.fee, seasonLabel(s.year), { playerId: p.id, fromId: from.id, toId: club.id });
  Object.assign(p, { clubId: club.id, squad: 'First team' as Squad, joined: opt.deadline ? contractSeasonYear(s, club.id) : s.year, captain: false, contractEnd: opt.deadline ? newContractEnd(s, club.id, 4) : Math.max(p.contractEnd, s.year + 3), morale: 'high' as const });
  noteJoined(s, p, from.id);
  return `${pName(p)} signs permanently for ${Math.round(opt.fee / 1e5) / 10}M.`;
}

/** Options to buy that lapse when the summer window shuts. */
export function lapseOptions(s: GameState) {
  if (!s.loanOptions?.length) return;
  const shut = windowsFor(s.clubs[s.userClubId]?.country ?? '', s.year).find((w) => w.name === 'Summer')?.to;
  s.loanOptions = s.loanOptions.filter(o => o.deadline ? dateOf(s) <= o.deadline : !(shut && dateOf(s) > shut && o.year <= s.year));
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

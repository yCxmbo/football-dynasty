import type { GameState, Player } from './types';
import { squadOf } from './index';
import { isHuman } from './humans';
import { aiCanCommitWage } from './ai-wages';
import { currentRetirementPlan } from './retirement-plans';
import { dateOf, openWindow } from './windows';
import { internationalRecruitmentBonus, recruitmentMarkets } from './ai-international-recruitment';
import { canRegisterRecruit } from './registration';
import { transferBanned } from './rules';
import { derbyName } from './rivalries';
import { aiFormation } from './managers';
import { slotsOf } from './match';
import { aiLoanPerformance, monitoredAILoan, successfulAILoan } from './ai-loan-monitor';
import { endLoan, moveOnLoan } from './loans';

const LIMIT = 2;
const seniors = (s: GameState, id: string) => squadOf(s, id).filter(p => p.squad === 'First team');

/** Conservative first pass: natural positions only, and a credible path to
 * the starting XI rather than a nominal place on a bigger bench. */
export function loanOpportunity(p: Player, senior: readonly Player[], slots: readonly string[]): number | undefined {
  const starters = slots.filter(pos => pos === p.pos).length;
  if (!starters || senior.length >= 25) return;
  const cover = senior.filter(q => q.pos === p.pos).sort((a, b) => b.ability - a.ability);
  const incumbent = cover[starters - 1];
  if (incumbent && p.ability < incumbent.ability + 4) return;
  const average = senior.length ? senior.reduce((sum, q) => sum + q.ability, 0) / senior.length : 60;
  if (p.ability < average - 12) return;
  return (incumbent ? p.ability - incumbent.ability : 15) +
    Math.max(0, starters * 2 - cover.length) * 5 + Math.min(35, p.potential - p.ability) * 0.2;
}

/** Do not weaken the parent club's permanent depth or lend its starters.
 * Academy players do not occupy a senior slot, but must be behind an
 * established player at the parent to justify a development move. */
export function canSpareForLoan(p: Player, permanent: readonly Player[], slots: readonly string[]): boolean {
  const retained = permanent.filter(q => q.id !== p.id);
  const cover = retained.filter(q => q.pos === p.pos);
  const starters = Math.max(1, slots.filter(pos => pos === p.pos).length);
  if (p.squad === 'First team' && (retained.length < 18 || cover.length < Math.max(p.pos === 'GK' ? 2 : 1, starters + 1))) return false;
  return cover.filter(q => q.ability >= p.ability).length >= starters;
}

function recordOf(s: GameState, id: string) {
  const league = s.clubs[id]?.league;
  return league ? s.independentDomesticSeasons?.[league] : undefined;
}

/** A foreign loan may span an intervening parent season boundary. Keep
 * two full parent-year labels of contract runway; the parent-expiry
 * settlement guard covers unusually delayed borrower rollovers. */
export function hasLoanContractRunway(contractEnd: number, parentYear: number, foreign: boolean): boolean {
  return Number.isInteger(contractEnd) && Number.isInteger(parentYear) &&
    contractEnd >= parentYear + (foreign ? 2 : 1);
}

/** Settle at the existing window market phase, after permanent business.
 * Foreign loans require both actual windows to be open, and each club's
 * own season ledger; the borrowing domestic year controls normal return. */
export function runAILoans(s: GameState, borrowerIds: readonly string[]): Player[] {
  if (!s.experimentalIndependentRollover || !s.independentDomesticSeasons) return [];
  const today = dateOf(s);
  const borrowers = [...new Set(borrowerIds)].filter(id => {
    const c = s.clubs[id], record = recordOf(s, id);
    return !!c && !!record && record.finalizedYear !== record.year && !isHuman(s, id) &&
      !!openWindow(s, c.country) && !transferBanned(s, id, today);
  });
  if (!borrowers.length) return [];
  const countries = new Set(Object.values(s.clubs).filter(c => c.league && recordOf(s, c.id)).map(c => c.country));
  const windows = new Map([...countries].map(country => [country, openWindow(s, country)]));
  const outgoing = new Map<string, number>();
  const pool: Player[] = [];
  const reserved = new Set((s.loanOptions ?? []).map(o => o.playerId));
  const listed = new Set(s.transferListedAI ?? []);
  for (const p of Object.values(s.players)) {
    if (p.loan) {
      outgoing.set(p.loan.from, (outgoing.get(p.loan.from) ?? 0) + 1);
      continue;
    }
    const c = s.clubs[p.clubId];
    if (!c?.league || !windows.get(c.country) || isHuman(s, c.id) || p.age < 18 || p.age > 23 ||
        p.potential - p.ability < 10 || p.preContract || currentRetirementPlan(s, p) ||
        p.injuredFor > 0 || reserved.has(p.id) || listed.has(p.id)) continue;
    const window = windows.get(c.country);
    if (window && p.aiLoanRecalledOn && p.aiLoanRecalledOn >= window.from) continue;
    pool.push(p);
  }
  const moved: Player[] = [];
  for (const id of borrowers) {
    const c = s.clubs[id], record = recordOf(s, id)!;
    const senior = seniors(s, id);
    if (senior.length >= 25 || senior.filter(p => p.loan).length >= LIMIT) continue;
    const slots = slotsOf(aiFormation(s, id));
    const markets = recruitmentMarkets(senior);
    let best: Player | undefined;
    let bestScore = -Infinity;
    for (const p of pool) {
      const parent = s.clubs[p.clubId], parentRecord = recordOf(s, p.clubId);
      const foreign = parent?.country !== c.country;
      if (p.loan || !parent || parent.id === id || parent.reputation < c.reputation ||
          !parentRecord || (!foreign && parentRecord.year !== record.year) || parentRecord.finalizedYear === parentRecord.year ||
          !hasLoanContractRunway(p.contractEnd, parentRecord.year, foreign) || (outgoing.get(parent.id) ?? 0) >= LIMIT ||
          derbyName(s, parent.id, id)) continue;
      const opportunity = loanOpportunity(p, senior, slots);
      if (opportunity === undefined || !aiCanCommitWage(s, id, p.wage) || !canRegisterRecruit(s, id, p, p.wage, senior)) continue;
      const permanent = seniors(s, parent.id).filter(q => !q.loan && !q.preContract && !currentRetirementPlan(s, q));
      if (!canSpareForLoan(p, permanent, slotsOf(aiFormation(s, parent.id)))) continue;
      const score = opportunity + internationalRecruitmentBonus(c, parent.country, p, markets);
      if (score > bestScore || (score === bestScore && p.id < (best?.id ?? ''))) {
        best = p; bestScore = score;
      }
    }
    if (!best) continue;
    const from = best.clubId;
    const parentYear = recordOf(s, from)!.year;
    const foreign = s.clubs[from].country !== c.country;
    moveOnLoan(s, best, id);
    if (foreign) best.loan!.international = { parentYear };
    best.loan!.monitor = { matches: [] };
    outgoing.set(from, (outgoing.get(from) ?? 0) + 1);
    moved.push(best);
  }
  return moved;
}

/** Review at a registration window before new business. A recall must
 * benefit the player without making the borrowing club unplayable or
 * forcing the parent to take on unaffordable wages. */
export function recallAIUnderusedLoans(s: GameState, parentIds: readonly string[]): Player[] {
  if (!s.experimentalIndependentRollover || !s.independentDomesticSeasons) return [];
  const parents = new Set(parentIds), today = dateOf(s);
  const recalled: Player[] = [];
  for (const p of Object.values(s.players)) {
    const l = p.loan;
    if (!l || !parents.has(l.from) || !monitoredAILoan(s, p) || !aiLoanPerformance(p, today).underused ||
        p.injuredFor > 0 || p.suspendedFor > 0 || (p.injuryReturnOn && p.injuryReturnOn > today) || p.preContract) continue;
    const parent = s.clubs[l.from], borrower = s.clubs[p.clubId];
    const record = recordOf(s, parent.id), loanYear = recordOf(s, borrower.id);
    if (!record || !loanYear || (!l.international && record.year !== loanYear.year) || record.finalizedYear === record.year ||
        loanYear.finalizedYear === loanYear.year || l.until !== loanYear.year || p.contractEnd <= record.year ||
        !openWindow(s, parent.country) || (l.international && !openWindow(s, borrower.country)) || !aiCanCommitWage(s, parent.id, p.wage)) continue;
    const parentTeam = seniors(s, parent.id);
    if (l.squad === 'First team' && loanOpportunity(p, parentTeam, slotsOf(aiFormation(s, parent.id))) === undefined) continue;
    const retained = seniors(s, borrower.id).filter(q => q.id !== p.id && !q.loan && !q.preContract && !currentRetirementPlan(s, q));
    if (retained.length < 18 || retained.filter(q => q.pos === p.pos).length < (p.pos === 'GK' ? 2 : 1)) continue;
    endLoan(s, p);
    p.aiLoanRecalledOn = today;
    recalled.push(p);
  }
  return recalled;
}

/** Both clubs must still benefit from continued employment at the borrower.
 * Check permanent parent coverage as if the loaned player were back in his
 * original squad, and the borrower's natural-position starting opportunity. */
export function canContinueAILoan(s: GameState, p: Player, year: number): boolean {
  const l = p.loan;
  if (!l || !monitoredAILoan(s, p) || l.until !== year || p.preContract || p.injuredFor > 0 ||
      s.transferListedAI?.includes(p.id)) return false;
  const parent = s.clubs[l.from], borrower = s.clubs[p.clubId];
  const source = recordOf(s, parent.id), destination = recordOf(s, borrower.id);
  if (!source || !destination || (!l.international && source.year !== year) || destination.year !== year ||
      p.contractEnd <= source.year || (l.international && !openWindow(s, parent.country)) ||
      derbyName(s, parent.id, borrower.id) || transferBanned(s, borrower.id, dateOf(s))) return false;
  const retained = seniors(s, parent.id).filter(q => !q.loan && !q.preContract && !currentRetirementPlan(s, q));
  const owned = { ...p, clubId: parent.id, squad: l.squad, loan: undefined };
  if (!canSpareForLoan(owned, retained, slotsOf(aiFormation(s, parent.id)))) return false;
  return loanOpportunity(p, seniors(s, borrower.id).filter(q => q.id !== p.id), slotsOf(aiFormation(s, borrower.id))) !== undefined;
}

/** Only one extra domestic campaign, with a contract covering the full
 * loan and time remaining afterwards. No fees or extra wages are invented. */
export function canExtendAILoan(s: GameState, p: Player, year: number): boolean {
  const l = p.loan;
  if (!l || l.international || (l.extensions ?? 0) >= 1 || p.age > 22 || p.potential - p.ability < 10 ||
      p.contractEnd <= year + 1 || !canContinueAILoan(s, p, year) ||
      !successfulAILoan(p, dateOf(s))) return false;
  const parent = recordOf(s, l.from), borrower = recordOf(s, p.clubId);
  return parent?.finalizedYear === year && borrower?.finalizedYear === year &&
    aiCanCommitWage(s, p.clubId, p.wage, p.wage);
}

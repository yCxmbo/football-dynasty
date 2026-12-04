import { aiCanCommitWage } from './ai-wages';
import { wageFor } from './world';
import { inAdministration } from './distress';
import { isHuman } from './humans';
import { squadOf } from './index';
import { completeDeal, spendable } from './market';
import { seasonLabel, type GameState, type Player } from './types';

/** Rank sale candidates by discounted proceeds plus annual wage savings.
 * Preserve at least 18 first-team players, two goalkeepers and one player
 * in each occupied primary position. Exclude existing loan/pre-contract deals.
 */
export function recoveryCandidates(squad: Player[]) {
  if (squad.length <= 18) return [];
  const counts = new Map<string, number>();
  for (const p of squad) counts.set(p.pos, (counts.get(p.pos) ?? 0) + 1);
  return squad.filter(p => !p.loan && !p.preContract && p.value > 0 &&
    (counts.get(p.pos) ?? 0) > (p.pos === 'GK' ? 2 : 1))
    .sort((a,b) => (b.value * 0.85 + b.wage * 52) - (a.value * 0.85 + a.wage * 52) || a.id.localeCompare(b.id));
}

/** Summer recovery: up to two actual, funded sales; no artificial cash.
 * Return true when the club is in recovery, so discretionary upgrades stop.
 */
export function recoverAIClub(s: GameState, clubId: string): boolean {
  const c = s.clubs[clubId];
  if (!c?.league || isHuman(s, clubId)) return false;
  if (!inAdministration(c) && c.balance >= -8_000_000) return false;
  c.transferBudget = 0;
  for (let i = 0; i < 2 && c.balance < 0; i++) {
    const candidates = recoveryCandidates(squadOf(s, clubId).filter(p => p.squad === 'First team'));
    const buyers = Object.values(s.clubs).filter(b => b.id !== clubId && b.league && !isHuman(s,b.id) && !inAdministration(b))
      .map(b => ({ club: b, budget: spendable(s,b.id) })).filter(b => b.budget > 0)
      .sort((a,b) => b.budget - a.budget || a.club.id.localeCompare(b.club.id));
    const p = candidates.find(p => buyers.some(b => b.budget >= Math.max(1, Math.round(p.value * 0.85)) && aiCanCommitWage(s,b.club.id,Math.max(p.wage,wageFor(p.ability,b.club.reputation)))));
    if (!p) break;
    const fee = Math.max(1, Math.round(p.value * 0.85));
    const buyer = buyers.find(b => b.budget >= fee && aiCanCommitWage(s,b.club.id,Math.max(p.wage,wageFor(p.ability,b.club.reputation))))!;
    completeDeal(s,p,buyer.club.id,fee,seasonLabel(s.year),false,true);
    c.transferBudget = 0;
  }
  return true;
}

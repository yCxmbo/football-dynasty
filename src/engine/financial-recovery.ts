import { aiCanCommitWage } from './ai-wages';
import { wageFor } from './world';
import { inAdministration } from './distress';
import { isHuman } from './humans';
import { squadOf, wageBillOf } from './index';
import { completeDeal, spendable } from './market';
import { seasonLabel, type GameState, type Player } from './types';
import { cashFlowProjection, staffPerWeek, stadiumUpkeepPerWeek } from './finance';
import { upkeepPerWeek } from './facilities';
import { dateOf, openWindow } from './windows';
import { canRegisterRecruit } from './registration';
import { transferBanned } from './rules';
import { derbyName } from './rivalries';
import { assessAISale } from './ai-sale-policy';
import { currentRetirementPlan } from './retirement-plans';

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

/** Cheap upper bound on four weeks of cash outflow. If even zero income
 * leaves cash positive, a detailed fixture-aware forecast cannot be negative.
 * Use all outstanding installments here rather than underestimate the risk. */
function needsLiquidityForecast(s: GameState, clubId: string): boolean {
  const c = s.clubs[clubId];
  const weekly = wageBillOf(s,clubId) + staffPerWeek(c) + stadiumUpkeepPerWeek(c) + upkeepPerWeek(s,clubId);
  const d = c.inheritedDebt;
  const debt = d ? Math.min(d.remaining,4*Math.round(d.annualPrincipal/52)) + 4*Math.round(d.remaining*d.annualRate/52) : 0;
  const installments = s.installments.filter(i=>i.clubId===clubId).reduce((sum,i)=>sum+i.remaining,0);
  return c.balance <= 4*weekly + installments + debt + 100;
}

/** Independent-window planning: protect discretionary cash before administration.
 * An AI club with a negative projected trough attempts at most two funded sales.
 * The normal sale policy protects permanent depth, credible cover and prospects.
 * No fictitious income, forced human deals or unscheduled transfers. */
export function recoverIndependentAIClub(s: GameState, clubId: string, season: string): { restricted: boolean; sold: Player[] } {
  const c = s.clubs[clubId], sold: Player[] = [];
  if (!s.experimentalIndependentRollover || !c?.league || !s.independentDomesticSeasons?.[c.league] ||
      isHuman(s,clubId) || !openWindow(s,c.country)) return { restricted:false,sold };
  const inAdmin = inAdministration(c);
  if (!inAdmin && !needsLiquidityForecast(s,clubId)) return { restricted:false,sold };
  let projection = cashFlowProjection(s,clubId);
  if (!inAdmin && projection.lowestBalance >= 0) return { restricted:false,sold };
  const today = dateOf(s);
  // Buyers are real AI clubs in their own open registration window. Keep
  // the existing owner-policy cash reserve plus four weeks of new wages.
  for (let attempt = 0; attempt < 2 && projection.lowestBalance < 0; attempt++) {
    const senior = squadOf(s,clubId).filter(p=>p.squad==='First team');
    const candidates = recoveryCandidates(senior).filter(p=>{
      if (currentRetirementPlan(s,p)) return false;
      const stance = assessAISale(s,p,senior).stance;
      return stance === 'available' || stance === 'normal';
    });
    const buyers = Object.values(s.clubs).filter(b=>b.id!==clubId && b.league && s.independentDomesticSeasons?.[b.league] &&
      b.balance>0 && b.transferBudget>0 && !isHuman(s,b.id) && !inAdministration(b) && openWindow(s,b.country) && !transferBanned(s,b.id,today) && !derbyName(s,clubId,b.id))
      .map(b=>({ club:b, budget:spendable(s,b.id) })).filter(b=>b.budget>0)
      .sort((a,b)=>b.budget-a.budget || a.club.id.localeCompare(b.club.id));
    let deal: { player: Player; buyerId: string; fee: number } | undefined;
    for (const p of candidates) {
      const fee = Math.max(1,Math.round(p.value*0.85));
      const buyer = buyers.find(({club,budget})=>{
        const wage = Math.max(p.wage,wageFor(p.ability,club.reputation));
        return budget >= fee + 4*wage && aiCanCommitWage(s,club.id,wage) && canRegisterRecruit(s,club.id,p,wage);
      });
      if (buyer) { deal={ player:p,buyerId:buyer.club.id,fee }; break; }
    }
    if (!deal) break;
    completeDeal(s,deal.player,deal.buyerId,deal.fee,season,false,true);
    sold.push(deal.player);
    projection = cashFlowProjection(s,clubId);
  }
  // Restrict discretionary acquisitions for this market settlement even if
  // sales restore liquidity. Do not confiscate unused transfer budgets.
  return { restricted:true,sold };
}

import { clubsInLeague, leagueDef, roundsOf } from './competitions';
import { attendance, merchandisePerWeek, sponsorshipPerWeek, ticketPrice } from './finance';
import { facilitiesOf, seatCost } from './facilities';
import { squadOf } from './index';
import { asClub, isHuman } from './humans';
import type { GameState } from './types';

/** Indicative gameplay valuation, not an appraisal or market transaction.
 * Revenue franchise excludes player sales, prizes and owner contributions.
 * Conservative asset weights avoid valuing every asset at replacement cost.
 */
export function clubValuation(s: GameState, clubId: string, ownedValues?: ReadonlyMap<string, number>) {
  const c = s.clubs[clubId];
  const l = leagueDef(s,c.league);
  const n = l ? clubsInLeague(s,l.id).length : 0;
  const rounds = l ? roundsOf(s,l.id) : 0;
  const crowd = n ? attendance(c,Math.ceil(n/2),n) : 0;
  const revenue = Math.round(rounds * (l?.tv ?? 0) + rounds/2 * crowd * ticketPrice(c) + 52 * (sponsorshipPerWeek(c) + merchandisePerWeek(c)));
  const squadValue = ownedValues ? (ownedValues.get(clubId) ?? 0) : squadOf(s,clubId).filter(p => !p.loan).reduce((sum,p) => sum + Math.max(0,p.value),0)
    + Object.values(s.players).filter(p => p.loan?.from === clubId && p.clubId !== clubId).reduce((sum,p) => sum + Math.max(0,p.value),0);
  const f = facilitiesOf(s,clubId);
  const infrastructure = Math.round(seatCost(c,c.capacity)*0.4 + (f.training+f.youth)*1_500_000);
  const franchise = Math.round(revenue * (0.6 + c.reputation/100));
  const enterprise = franchise + Math.round(squadValue*0.5) + infrastructure;
  const debt = Math.max(0,c.inheritedDebt?.remaining ?? 0) + (isHuman(s,clubId) ? asClub(s,clubId,() => (s.loans ?? []).reduce((sum,l) => sum + Math.max(0,l.left),0)) : 0);
  const payables = (s.installments ?? []).filter(i=>i.clubId===clubId).reduce((sum,i)=>sum+Math.max(0,i.remaining),0) + Math.max(0,(f.project?.cost ?? 0)-(f.project?.paid ?? 0));
  const receivables = (s.installments ?? []).filter(i=>i.toClubId===clubId).reduce((sum,i)=>sum+Math.max(0,i.remaining),0);
  const netAssets = enterprise + c.balance + receivables - debt - payables;
  return { revenue,squadValue,infrastructure,franchise,enterprise,cash:c.balance,debt,payables,receivables,netAssets,equity:Math.max(0,netAssets) };
}

export interface ValuationSnapshot {
  year: number;
  enterprise: number;
  equity: number;
}

/** Once per season, after summer transactions and the new calendar.
 * Batch owned-player values to avoid a full player scan for every club.
 * Do not backfill fictional historical values for older saves. */
function ownedPlayerValues(s: GameState) {
  const owned = new Map<string, number>();
  for (const p of Object.values(s.players)) {
    const id = p.loan?.from ?? p.clubId;
    owned.set(id, (owned.get(id) ?? 0) + Math.max(0,p.value));
  }
  return owned;
}

export function recordValuations(s: GameState) {
  const owned = ownedPlayerValues(s);
  for (const c of Object.values(s.clubs)) {
    if (!c.league || c.reserve || c.valuationHistory?.some(v => v.year === s.year)) continue;
    const v = clubValuation(s,c.id,owned);
    if (!Number.isFinite(v.enterprise) || !Number.isFinite(v.equity)) continue;
    (c.valuationHistory ??= []).push({ year:s.year, enterprise:v.enterprise, equity:v.equity });
    c.valuationHistory = c.valuationHistory.slice(-30);
  }
}

export type ValuationMetric = 'enterprise' | 'equity';
/** Live rankings within the simulated playable world, not real market rankings. */
export function valuationRankings(s: GameState, metric: ValuationMetric = 'equity', league?: string) {
  const owned = ownedPlayerValues(s);
  return Object.values(s.clubs).filter(c => c.league && !c.reserve && (!league || c.league === league))
    .map(c => ({clubId:c.id, ...clubValuation(s,c.id,owned)}))
    .filter(v => Number.isFinite(v.enterprise) && Number.isFinite(v.equity))
    .sort((a,b) => b[metric]-a[metric] || a.clubId.localeCompare(b.clubId))
    .map((v,i) => ({...v, rank:i+1}));
}

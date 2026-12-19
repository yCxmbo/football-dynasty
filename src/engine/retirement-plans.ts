import type { GameState, Player } from './types';

export interface RetirementPlan {
  clubId: string;
  country: string;
  season: number;
  announcedOn: string;
}

/** Veteran longevity is a balancing rule, not a universal age cutoff. */
export function retirementAge(p: Player): number {
  const fitness = p.attributes['Natural Fitness'] ?? 10;
  const physical = fitness >= 15 ? 1 : fitness <= 7 ? -1 : 0;
  const ability = p.ability >= 145 ? 1 : p.ability < 80 ? -2 : 0;
  const position = p.pos === 'GK' ? 1 : 0;
  const resilience = p.hidden.injuryProneness >= 17 ? -1 : 0;
  return Math.max(33, Math.min(40, 36 + physical + ability + position + resilience));
}

/** A plan is for a particular club's closing domestic season. An outstanding
 * loan or pre-contract must never be abandoned to satisfy an announcement. */
export function currentRetirementPlan(s: GameState, p: Player): RetirementPlan | undefined {
  if (!s.experimentalIndependentRollover || !p.retirementPlan || p.loan || p.preContract) return;
  const club = s.clubs[p.clubId];
  const season = club?.league ? s.independentDomesticSeasons?.[club.league]?.year : undefined;
  const plan = p.retirementPlan;
  if (club && plan.clubId === p.clubId && plan.country === club.country && plan.season === season) return plan;
}

/** Daily review, idempotent across intraday stops and save reloads. */
export function progressRetirementPlans(s: GameState, date: string): Player[] {
  if (!s.experimentalIndependentRollover || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date))) return [];
  const announced: Player[] = [];
  const calendarYear = Number(date.slice(0, 4));
  for (const p of Object.values(s.players)) {
    if (currentRetirementPlan(s, p)) continue;
    // Transfers, new obligations and past domestic years invalidate old plans.
    if (p.retirementPlan) delete p.retirementPlan;
    if (p.age < 32 || p.loan || p.preContract) continue;
    const club = s.clubs[p.clubId];
    const record = club?.league ? s.independentDomesticSeasons?.[club.league] : undefined;
    if (!club || !record || record.finalizedYear === record.year) continue;
    const projectedAge = p.age + (p.independentDevelopmentYear === calendarYear ? 0 : 1);
    if (projectedAge < retirementAge(p)) continue;
    p.retirementPlan = { clubId: p.clubId, country: club.country, season: record.year, announcedOn: date };
    announced.push(p);
  }
  return announced;
}

export function plannedRetirements(s: GameState, country: string, season: number): Player[] {
  return Object.values(s.players).filter(p => {
    const plan = currentRetirementPlan(s, p);
    return plan?.country === country && plan.season === season;
  });
}

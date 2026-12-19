import type { GameState, Player } from './types';
import { adjustPlayerTrust } from './player-trust';

export type CareerMetric = 'apps' | 'goals' | 'assists' | 'cleanSheets' | 'potm';
export type CareerTotals = Record<CareerMetric, number>;
export interface CareerMilestone {
  metric: CareerMetric;
  target: number;
  clubId: string;
  date: string;
  rewarded?: true;
}
export interface CareerMilestoneEvent extends CareerMilestone { playerId: string }
export const CAREER_MILESTONE_TARGETS: Record<CareerMetric, readonly number[]> = {
  apps:[50,100,200,300,500,750,1000], goals:[25,50,100,150,200,300,500],
  assists:[25,50,100,150,200,300], cleanSheets:[25,50,100,150,200,300], potm:[10,25,50,100,150],
};
export const CAREER_METRICS = Object.keys(CAREER_MILESTONE_TARGETS) as CareerMetric[];
export const CAREER_METRIC_LABELS: Record<CareerMetric, string> = {
  apps:'Competitive appearances', goals:'Career goals', assists:'Career assists', cleanSheets:'Career clean sheets', potm:'Player of the match awards',
};

/** The archived and active independent buckets are disjoint. Never add legacy
 * career or current totals, which may include the same matches. */
export function recordedCareerTotals(p: Pick<Player,'independentStats'|'independentCareer'>): CareerTotals {
  const total: CareerTotals = {apps:0,goals:0,assists:0,cleanSheets:0,potm:0};
  for (const row of [...(p.independentCareer ?? []), ...Object.values(p.independentStats ?? {})]) {
    for (const metric of CAREER_METRICS) {
      const n = row[metric];
      if (Number.isFinite(n) && n > 0) total[metric] += n;
    }
  }
  return total;
}

/** Called after incrementing the competitive match's statistical bucket.
 * Only thresholds crossed by this actual match earn a dated receipt; old
 * saves already above a threshold never receive backdated celebrations. */
export function recordCareerMilestones(p: Player, clubId: string, date: string, delta: CareerTotals): CareerMilestoneEvent[] {
  if (!Number.isFinite(Date.parse(date))) return [];
  const total = recordedCareerTotals(p);
  const events: CareerMilestoneEvent[] = [];
  for (const metric of CAREER_METRICS) {
    if (!(delta[metric] > 0)) continue;
    const before = total[metric] - delta[metric];
    for (const target of CAREER_MILESTONE_TARGETS[metric]) {
      if (before >= target || total[metric] < target ||
          p.careerMilestones?.some(m => m.metric === metric && m.target === target)) continue;
      const milestone: CareerMilestone = {metric,target,clubId,date};
      (p.careerMilestones ??= []).unshift(milestone);
      events.push({...milestone,playerId:p.id});
    }
  }
  return events;
}

/** A single small boost per match, even if two milestones were reached.
 * The awarded receipts survive reloads and prevent duplicate reactions. */
export function celebrateCareerMilestones(s: GameState, p: Player, events: readonly CareerMilestoneEvent[]): boolean {
  if (!s.experimentalIndependentRollover || p.clubId !== s.userClubId || p.squad !== 'First team') return false;
  const receipts = (p.careerMilestones ?? []).filter(m => !m.rewarded && m.clubId === p.clubId &&
    events.some(e => e.playerId === p.id && e.metric === m.metric && e.target === m.target && e.clubId === m.clubId && e.date === m.date));
  if (!receipts.length) return false;
  receipts.forEach(m => { m.rewarded = true; });
  if (p.dailyDissatisfaction) p.dailyDissatisfaction.score = Math.max(0,p.dailyDissatisfaction.score-3);
  adjustPlayerTrust(s,p,2,receipts[0].date);
  return true;
}

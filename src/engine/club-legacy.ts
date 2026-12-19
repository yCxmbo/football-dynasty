import type { GameState, IndependentPlayerSeasonStats, Player } from './types';
import type { CareerTotals, CareerMetric } from './career-milestones';

export type ClubLegacyTier = 'contributor' | 'fan-favourite' | 'club-icon' | 'club-legend';
export interface ClubLegacyStats extends CareerTotals {
  firstYear: number;
  lastYear: number;
  seasons: number;
  averageRating: number;
  score: number;
  tier: ClubLegacyTier;
}
export interface ClubLegacyEntry extends ClubLegacyStats {
  playerId: string;
  name: string;
  position: Player['pos'];
  status: 'active' | 'former' | 'retired';
}
const metrics: CareerMetric[] = ['apps','goals','assists','cleanSheets','potm'];
const positive = (n:number) => Number.isFinite(n) && n > 0 ? n : 0;

/** Only independent competitive matches credited to this stable club ID.
 * Service is worth up to 60 points, match quality 20 and contributions 20.
 * A minimum appearance requirement prevents instant legend status. */
export function clubLegacyStats(rows: readonly IndependentPlayerSeasonStats[], clubId: string): ClubLegacyStats | undefined {
  const own = rows.filter(r => r.clubId === clubId && positive(r.apps) > 0);
  if (!own.length) return undefined;
  const total: CareerTotals = {apps:0,goals:0,assists:0,cleanSheets:0,potm:0};
  let ratingSum=0;
  for (const r of own) {
    for (const metric of metrics) total[metric] += positive(r[metric]);
    ratingSum += positive(r.ratingSum);
  }
  const averageRating = ratingSum/total.apps;
  const service = Math.min(60,total.apps*0.2);
  const quality = Math.max(0,Math.min(20,(averageRating-6)*10));
  const contributions = Math.min(20,total.goals*0.2 + total.assists*0.2 + total.cleanSheets*0.3 + total.potm*0.7);
  const score = Math.round(service+quality+contributions);
  const tier: ClubLegacyTier = total.apps >= 150 && score >= 65 ? 'club-legend'
    : total.apps >= 100 && score >= 45 ? 'club-icon'
    : total.apps >= 50 && score >= 25 ? 'fan-favourite' : 'contributor';
  const years = [...new Set(own.map(r=>r.year))].sort((a,b)=>a-b);
  return {...total,firstYear:years[0],lastYear:years[years.length-1],seasons:years.length,averageRating,score,tier};
}

/** Active/former and retired players share one ID-keyed leaderboard.
 * Never add overlapping legacy career rows/current totals or match names. */
export function clubLegacyEntries(s: GameState, clubId: string): ClubLegacyEntry[] {
  if (!s.experimentalIndependentRollover || !s.clubs[clubId]) return [];
  const entries: ClubLegacyEntry[] = [];
  for (const p of Object.values(s.players)) {
    const stats = clubLegacyStats([...(p.independentCareer ?? []),...Object.values(p.independentStats ?? {})],clubId);
    if (stats) entries.push({...stats,playerId:p.id,name:p.name,position:p.pos,status:p.clubId === clubId ? 'active' : 'former'});
  }
  for (const r of Object.values(s.retiredPlayerArchive ?? {})) {
    if (s.players[r.playerId]) continue;
    const stats = clubLegacyStats(r.independentCareer,clubId);
    if (stats) entries.push({...stats,playerId:r.playerId,name:r.name,position:r.position,status:'retired'});
  }
  return entries.sort((a,b)=>b.score-a.score || b.apps-a.apps || b.goals-a.goals || a.playerId.localeCompare(b.playerId));
}

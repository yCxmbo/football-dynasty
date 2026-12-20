import { recordAILoanMatch } from './ai-loan-monitor';
import { recordCareerMilestones, type CareerMilestoneEvent } from './career-milestones';
import type { GameState, Fixture, DomesticSeasonRecord } from './types';

/** Track the playing club's domestic year at match time, not the player's
 * eventual employer. Include competitive continental games, exclude friendlies.
 * Legacy current totals remain unchanged until the UI and settlement migrate. */
export function recordIndependentPlayerStats(s: GameState, f: Fixture): CareerMilestoneEvent[] {
  if (!f.result || f.comp === 'friendly' || !s.independentDomesticSeasons) return [];
  recordAILoanMatch(s, f);
  const milestones: CareerMilestoneEvent[] = [];
  const effectiveTime = Date.parse(f.date) + (f.tv?.shift ?? 0)*86_400_000;
  const date = Number.isFinite(effectiveTime) ? new Date(effectiveTime).toISOString().slice(0,10) : '';
  const r = f.result;
  const best = [...r.ratings.home, ...r.ratings.away].filter(x => x.minutes >= 30).sort((a,b) => b.rating-a.rating)[0];
  for (const [id, ratings, conceded] of [[f.homeId, r.ratings.home, r.score[1]], [f.awayId, r.ratings.away, r.score[0]]] as const) {
    const club = s.clubs[id];
    const record: DomesticSeasonRecord | undefined = club?.league ? s.independentDomesticSeasons[club.league] : undefined;
    if (!record) continue;
    const key = JSON.stringify([club.country, record.year, id]);
    for (const rating of ratings) {
      const p = s.players[rating.playerId];
      if (!p || !Number.isFinite(rating.minutes) || rating.minutes <= 0) continue;
      const stats = ((p.independentStats ??= {})[key] ??= { country: club.country, year: record.year, clubId: id, club: club.name, apps: 0, goals: 0, assists: 0, ratingSum: 0, cleanSheets: 0, potm: 0 });
      stats.apps++;
      stats.goals += rating.goals;
      stats.assists += rating.assists;
      stats.ratingSum += rating.rating;
      const cleanSheets = !conceded && p.pos === 'GK' && rating.minutes >= 60 ? 1 : 0;
      const potm = best?.playerId === p.id ? 1 : 0;
      stats.cleanSheets += cleanSheets;
      stats.potm += potm;
      if (s.experimentalIndependentRollover && date) {
        milestones.push(...recordCareerMilestones(p,id,date,{apps:1,goals:rating.goals,assists:rating.assists,cleanSheets,potm}));
      }
    }
  }
  return milestones;
}

/** Move only the closing country's buckets into history. Players who moved
 * abroad retain their other active buckets. Removing archived buckets makes
 * repeated settlement a no-op. Do not reset shared discipline or current totals. */
export function settleIndependentPlayerStats(s: GameState, country: string, year: number): void {
  for (const p of Object.values(s.players)) {
    for (const [key, stats] of Object.entries(p.independentStats ?? {})) {
      if (stats.country !== country || stats.year !== year) continue;
      (p.independentCareer ??= []).unshift({ ...stats });
      delete p.independentStats![key];
    }
  }
}

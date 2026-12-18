import type { Fixture, GameState, Player } from './types';

const DAY = 86_400_000;
export interface DevelopmentAppearance { fixtureId: string; date: string; minutes: number; friendly: boolean; performance?: { clubId: string; goals: number; assists: number; rating: number; cleanSheet: boolean } }

/** Capture appearances before the AI result is slimmed. Retain only a
 * rolling 28-day window, including extra time and friendly appearances. */
export function recordDevelopmentAppearances(s: GameState, f: Fixture): void {
  if (!s.experimentalIndependentRollover || !f.result) return;
  const time = Date.parse(f.date);
  if (!Number.isFinite(time)) return;
  const date = new Date(time + (f.tv?.shift ?? 0) * DAY).toISOString().slice(0, 10);
  for (const [clubId, ratings, conceded] of [[f.homeId, f.result.ratings.home, f.result.score?.[1]], [f.awayId, f.result.ratings.away, f.result.score?.[0]]] as const) for (const rating of ratings) {
    const p = s.players[rating.playerId];
    if (!p || !Number.isFinite(rating.minutes) || rating.minutes <= 0) continue;
    const history = (p.developmentAppearances ?? []).filter(a => Date.parse(a.date) >= Date.parse(date) - 27 * DAY);
    if (!history.some(a => a.fixtureId === f.id)) {
      const performance = f.comp !== 'friendly' && [rating.goals,rating.assists,rating.rating,conceded].every(n => typeof n === 'number' && Number.isFinite(n))
        ? { clubId, goals:rating.goals, assists:rating.assists, rating:rating.rating, cleanSheet:conceded === 0 } : undefined;
      history.push({ fixtureId: f.id, date, minutes: Math.min(120, rating.minutes), friendly: f.comp === 'friendly', ...(performance ? { performance } : {}) });
    }
    p.developmentAppearances = history;
  }
}

/** Experience is credited after the effective match date, not before kickoff.
 * Friendlies contribute half the competitive experience. */
export function recentDevelopmentMinutes(p: Player, date: string): number {
  const now = Date.parse(date);
  return (p.developmentAppearances ?? []).reduce((sum, a) => {
    const age = (now - Date.parse(a.date)) / DAY;
    return age >= 1 && age <= 28 ? sum + a.minutes * (a.friendly ? 0.5 : 1) : sum;
  }, 0);
}

/** Modest playing-time modifier for first-team development. Youth players
 * retain their existing youth competition participation multiplier. */
export function playingTimeDevelopmentFactor(p: Player, date: string): number {
  if (p.squad !== 'First team' || p.age > 28) return 1;
  const minutes = recentDevelopmentMinutes(p, date);
  return 0.85 + Math.min(1, minutes / 360) * 0.35;
}

export function pruneDevelopmentAppearances(p: Player, date: string): void {
  if (!p.developmentAppearances) return;
  const cutoff = Date.parse(date) - 28 * DAY;
  p.developmentAppearances = p.developmentAppearances.filter(a => Date.parse(a.date) >= cutoff);
  if (!p.developmentAppearances.length) delete p.developmentAppearances;
}

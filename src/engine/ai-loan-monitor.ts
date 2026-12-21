import type { Fixture, GameState, Player } from './types';
import { squadOf } from './index';
import { isHuman } from './humans';

export interface AILoanMatch { fixtureId: string; date: string; minutes: number; rating?: number }
export interface AILoanMonitor { matches: AILoanMatch[] }
const DAY = 86_400_000;

/** Only monitor ordinary AI-to-AI development loans. Existing
 * saves start collecting from the next match, without fabricated history. */
export function monitoredAILoan(s: GameState, p: Player): boolean {
  const loan = p.loan;
  const from = loan && s.clubs[loan.from], to = s.clubs[p.clubId];
  return !!(s.experimentalIndependentRollover && p.age <= 24 && loan?.at && !loan.option && !loan.obligation &&
    from?.league && to?.league && (from.country === to.country || !!loan.international) &&
    !isHuman(s, from.id) && !isHuman(s, to.id));
}

/** Record one competitive opportunity while the fixture still has full
 * player ratings. Unavailable nonparticipants are not counted as benched.
 * The receipt travels with the loan and survives fixture archival/reload. */
export function recordAILoanMatch(s: GameState, f: Fixture): void {
  if (!s.experimentalIndependentRollover || !f.result || f.comp === 'friendly') return;
  const time = Date.parse(f.date) + (f.tv?.shift ?? 0) * DAY;
  if (!Number.isFinite(time)) return;
  const date = new Date(time).toISOString().slice(0, 10);
  for (const [clubId, ratings] of [[f.homeId, f.result.ratings.home], [f.awayId, f.result.ratings.away]] as const) {
    if (isHuman(s, clubId)) continue;
    for (const p of squadOf(s, clubId)) {
      if (!monitoredAILoan(s, p) || date < p.loan!.at!.date) continue;
      const rating = ratings.find(r => r.playerId === p.id);
      const minutes = rating && Number.isFinite(rating.minutes) ? Math.max(0, Math.min(90, rating.minutes)) : 0;
      if (!minutes && (p.injuredFor > 0 || p.suspendedFor > 0 || (p.injuryReturnOn && p.injuryReturnOn > date))) continue;
      const monitor = (p.loan!.monitor ??= { matches: [] });
      if (monitor.matches.some(m => m.fixtureId === f.id)) continue;
      monitor.matches.push({ fixtureId: f.id, date, minutes, ...(minutes && Number.isFinite(rating?.rating) ? { rating: rating!.rating } : {}) });
    }
  }
}

/** Assess the last eight eligible competitive opportunities. Require six
 * observations and at least 60 elapsed days before acting on a poor share. */
export function aiLoanPerformance(p: Player, date: string) {
  const start = p.loan?.at?.date;
  const elapsed = start ? (Date.parse(date) - Date.parse(start)) / DAY : NaN;
  const matches = (p.loan?.monitor?.matches ?? []).filter(m => m.date <= date)
    .slice().sort((a, b) => a.date.localeCompare(b.date) || a.fixtureId.localeCompare(b.fixtureId)).slice(-8);
  const minutes = matches.reduce((sum, m) => sum + m.minutes, 0);
  const played = matches.filter(m => m.minutes > 0);
  const rated = played.filter(m => Number.isFinite(m.rating));
  const share = matches.length ? minutes / (90 * matches.length) : 0;
  return { games: matches.length, apps: played.length, minutes, share,
    rating: rated.length ? rated.reduce((sum, m) => sum + m.rating!, 0) / rated.length : undefined,
    underused: elapsed >= 60 && matches.length >= 6 && share < 0.25 };
}

/** A sustained successful spell, rather than a brief run of appearances.
 * The purchase decision uses a stricter performance bar than an extension. */
export function successfulAILoan(p: Player, date: string, purchase = false): boolean {
  const at = p.loan?.at?.date;
  const elapsed = at ? (Date.parse(date) - Date.parse(at)) / DAY : NaN;
  if (!Number.isFinite(elapsed) || elapsed < 90) return false;
  const latest = (p.loan?.monitor?.matches ?? []).filter(m => m.date <= date)
    .reduce((last, m) => m.date > last ? m.date : last, '');
  const age = (Date.parse(date) - Date.parse(latest)) / DAY;
  if (!Number.isFinite(age) || age > 60) return false;
  const report = aiLoanPerformance(p, date);
  return report.games >= 8 && report.apps >= 6 &&
    report.share >= (purchase ? 0.65 : 0.55) &&
    (report.rating ?? 0) >= (purchase ? 6.8 : 6.6);
}

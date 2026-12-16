import type { GameState } from './types';

/** Claim one chronological day of world events. A saved checkpoint prevents
 * duplicate processing on reload; rejecting skipped dates exposes callers
 * which attempt to bypass the daily timeline. */
export function claimIndependentDay(s: GameState, date: string): boolean {
  const time = Date.parse(date);
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== date) return false;
  const previous = s.independentDailyProcessedOn;
  if (previous && time - Date.parse(previous) !== 86_400_000) return false;
  s.independentDailyProcessedOn = date;
  return true;
}

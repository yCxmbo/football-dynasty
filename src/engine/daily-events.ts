import type { GameState } from './types';
import { claimIndependentDay } from './daily-clock';

export const DAILY_EVENT_ORDER = ['manager', 'scheduled', 'broadcast', 'market', 'notifications'] as const;
export type DailyEventId = typeof DAILY_EVENT_ORDER[number];
export type DailyEventHandlers = Record<Exclude<DailyEventId, 'scheduled'>, () => void> & { scheduled?: () => void };

/** Checkpoint successful phases, not attempted phases. The daily completion
 * marker is written only after all handlers finish. Failed phases may be
 * retried; their own handlers must provide transactional or idempotent work. */
export function runDailyEvents(s: GameState, date: string, independent: boolean, handlers: DailyEventHandlers): boolean {
  if (!independent) {
    for (const id of DAILY_EVENT_ORDER) handlers[id]?.();
    return true;
  }
  const time = Date.parse(date);
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== date) return false;
  const previous = s.independentDailyProcessedOn;
  if (previous && time - Date.parse(previous) !== 86_400_000) return false;
  const pending = s.independentDailyProgress;
  if (pending && pending.date !== date) return false;
  const progress = pending ?? (s.independentDailyProgress = { date, nextPhase: 0 });
  if (!Number.isInteger(progress.nextPhase) || progress.nextPhase < 0 || progress.nextPhase > DAILY_EVENT_ORDER.length) return false;
  for (let i = progress.nextPhase; i < DAILY_EVENT_ORDER.length; i++) {
    handlers[DAILY_EVENT_ORDER[i]]?.();
    progress.nextPhase = i + 1;
  }
  if (!claimIndependentDay(s, date)) return false;
  delete s.independentDailyProgress;
  return true;
}

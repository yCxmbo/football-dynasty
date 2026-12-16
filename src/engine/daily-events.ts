import type { GameState } from './types';
import { claimIndependentDay } from './daily-clock';

export const DAILY_EVENT_ORDER = ['manager', 'broadcast', 'market', 'notifications'] as const;
export type DailyEventId = typeof DAILY_EVENT_ORDER[number];
export type DailyEventHandlers = Record<DailyEventId, () => void>;

/** Execute existing daily systems in a fixed dependency order. In particular,
 * market notifications must follow the market itself. Claim the date only
 * for opted-in careers; legacy callers retain their existing behavior.
 * Handlers are synchronous and must not recursively advance the clock. */
export function runDailyEvents(s: GameState, date: string, independent: boolean, handlers: DailyEventHandlers): boolean {
  if (independent && !claimIndependentDay(s, date)) return false;
  for (const id of DAILY_EVENT_ORDER) handlers[id]();
  return true;
}

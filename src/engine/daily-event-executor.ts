import type { GameState } from './types';
import { dueDailyEvents, acknowledgeDailyEvent, type DailyEventKind, type ScheduledDailyEvent } from './daily-event-queue';

export type ScheduledEventHandlers = Partial<Record<DailyEventKind, (event: ScheduledDailyEvent) => boolean>>;

/** Process a bounded snapshot of due work. Unsupported or deferred work stays
 * queued; exceptions propagate without acknowledging the failed event.
 * Handlers must be idempotent, since mutations are not transactional. */
export function executeDueDailyEvents(s: GameState, date: string, handlers: ScheduledEventHandlers, minute = 1439, limit = 100): string[] {
  if (!Number.isSafeInteger(limit) || limit < 1) return [];
  const completed: string[] = [];
  for (const event of dueDailyEvents(s, date, minute).filter(event => handlers[event.kind] !== undefined).slice(0, limit)) {
    const handler = handlers[event.kind];
    if (handler?.(event) && acknowledgeDailyEvent(s, event.id, date, minute)) completed.push(event.id);
  }
  return completed;
}

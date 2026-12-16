import type { GameState } from './types';

export type DailyEventKind = 'training' | 'medical' | 'scouting' | 'transfer' | 'finance' | 'match-preparation';
export interface ScheduledDailyEvent {
  id: string;
  date: string;
  /** Minute of the simulation day, not wall-clock time. */
  minute: number;
  kind: DailyEventKind;
  subjectId: string;
}
const KINDS: readonly DailyEventKind[] = ['training', 'medical', 'scouting', 'transfer', 'finance', 'match-preparation'];

function validDate(date: string): boolean {
  const t = Date.parse(date);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === date;
}
function compare(a: ScheduledDailyEvent, b: ScheduledDailyEvent): number {
  return a.date.localeCompare(b.date) || a.minute - b.minute ||
    KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

/** Schedule future work without changing the simulation clock. IDs identify
 * outstanding work; callers should use stable, domain-specific IDs. */
export function scheduleDailyEvent(s: GameState, event: ScheduledDailyEvent): boolean {
  if (!s.experimentalIndependentRollover || !event.id.trim() || !event.subjectId.trim() ||
      !validDate(event.date) || !Number.isInteger(event.minute) || event.minute < 0 || event.minute >= 1440 ||
      !KINDS.includes(event.kind) || (s.independentDailyProcessedOn && event.date <= s.independentDailyProcessedOn) ||
      s.independentDailyQueue?.some(e => e.id === event.id)) return false;
  (s.independentDailyQueue ??= []).push({ ...event });
  s.independentDailyQueue.sort(compare);
  return true;
}

/** Read due work, including overdue items, without removing it. A consumer
 * acknowledges an event only after its domain-specific work succeeds. */
export function dueDailyEvents(s: GameState, date: string, minute = 1439): ScheduledDailyEvent[] {
  if (!s.experimentalIndependentRollover || !validDate(date) || !Number.isInteger(minute) || minute < 0 || minute >= 1440) return [];
  return (s.independentDailyQueue ?? []).filter(e => e.date < date || (e.date === date && e.minute <= minute)).sort(compare).map(e => ({ ...e }));
}

export function acknowledgeDailyEvent(s: GameState, id: string, date: string, minute = 1439): boolean {
  if (!dueDailyEvents(s, date, minute).some(e => e.id === id)) return false;
  s.independentDailyQueue = s.independentDailyQueue!.filter(e => e.id !== id);
  return true;
}

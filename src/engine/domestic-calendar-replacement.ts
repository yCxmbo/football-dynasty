import type { GameState, Fixture, Slot } from './types';
import { buildCalendarSlots, type DatedCompetitionRound } from './calendar-builder';

export interface CalendarReplacement {
  calendar: Slot[];
  fixtures: Fixture[];
  matchday: number;
}

/** Pure planning operation. The caller must archive removed results first
 * and reset the affected competition state before installing the plan.
 * No current or future round may be removed, and no live match may exist.
 * Preserve the original shared week anchor even when early slots disappear. */
export function planDomesticCalendarReplacement(
  s: Pick<GameState, 'calendar' | 'fixtures' | 'matchday' | 'today' | 'pendingLive' | 'comps'>,
  scope: ReadonlySet<string>,
  replacement: readonly DatedCompetitionRound[],
): CalendarReplacement | undefined {
  if (!scope.size || !replacement.length || !s.calendar.length || Object.keys(s.pendingLive ?? {}).length) return undefined;
  for (const id of scope) {
    const kind = s.comps[id]?.kind;
    if (kind !== 'league' && kind !== 'title' && kind !== 'playoff' && kind !== 'cup' && kind !== 'super' && kind !== 'continental') return undefined;
    if (!replacement.some(e => e.comp === id)) return undefined;
  }
  const next = s.calendar[s.matchday - 1];
  const previous = s.calendar[Math.min(s.matchday - 2, s.calendar.length - 1)];
  if (!previous) return undefined;
  // Today's fixtures have not yet been played at a day boundary. Allow
  // replacement on today, but never on or before the last completed slot.
  if (replacement.some(e => !scope.has(e.comp) || e.date <= previous.date || (s.today !== undefined && e.date < s.today))) return undefined;
  if (s.calendar.some(slot => slot.index >= s.matchday && slot.entries.some(e => scope.has(e.comp)))) return undefined;
  if (s.fixtures.some(f => scope.has(f.comp) && (!f.result || f.matchday >= s.matchday))) return undefined;
  const first = s.calendar[0];
  const anchor = new Date(first.date);
  anchor.setUTCDate(anchor.getUTCDate() - (anchor.getUTCDay() + 1) % 7 - (first.week - 1) * 7);
  const retained = s.calendar.flatMap(slot => slot.entries.filter(e => !scope.has(e.comp)).map(e => ({ ...e, date: slot.date })));
  let calendar: Slot[];
  try {
    calendar = buildCalendarSlots([...retained, ...replacement], anchor.toISOString().slice(0, 10));
  } catch (error) {
    if (error instanceof RangeError) return undefined;
    throw error;
  }
  const byDate = new Map(calendar.map(slot => [slot.date, slot]));
  const fixtures: Fixture[] = [];
  for (const f of s.fixtures) {
    if (scope.has(f.comp)) continue;
    const slot = byDate.get(f.date);
    if (!slot?.entries.some(e => e.comp === f.comp && e.round === f.round)) return undefined;
    fixtures.push({ ...f, matchday: slot.index });
  }
  const firstFuture = calendar.find(slot => slot.date > previous.date);
  // If the old next slot survived, no replacement may rewind progression.
  if (firstFuture && s.today && firstFuture.date < s.today) return undefined;
  if (next && !s.today && firstFuture && firstFuture.date < next.date) return undefined;
  return { calendar, fixtures, matchday: firstFuture?.index ?? calendar.length + 1 };
}

import type { GameState } from './types';

export const INTRADAY_CHECKPOINTS = [480, 720, 1080, 1439] as const;
export type IntradayCheckpoint = typeof INTRADAY_CHECKPOINTS[number];

function validDate(date: string): boolean {
  const time = Date.parse(date);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date;
}

/** Advance through deterministic time boundaries. Store the cursor only
 * after the handler returns; previously completed boundaries are not replayed.
 * Handlers must be idempotent if they mutate state before throwing. */
export function advanceIntraday(s: GameState, date: string, through: number, process: (minute: number) => void): boolean {
  if (!s.experimentalIndependentRollover || !validDate(date) || !Number.isInteger(through) || through < 0 || through > 1439) return false;
  const old = s.independentIntradayClock;
  if (old && (date < old.date || (date === old.date && through <= old.minute))) return false;
  if (old && date > old.date && (old.minute !== 1439 || Date.parse(date) - Date.parse(old.date) !== 86_400_000)) return false;
  const previous = old?.date === date ? old.minute : -1;
  let cursor = previous;
  while (cursor < through) {
    // Re-read pending events after each callback so newly scheduled work
    // can be picked up without skipping a minute or replaying a boundary.
    let minute = through;
    for (const checkpoint of INTRADAY_CHECKPOINTS) if (checkpoint > cursor && checkpoint < minute) minute = checkpoint;
    for (const event of s.independentDailyQueue ?? []) {
      if (event.date === date && event.minute > cursor && event.minute < minute) minute = event.minute;
    }
    process(minute);
    s.independentIntradayClock = { date, minute };
    cursor = minute;
  }
  return true;
}

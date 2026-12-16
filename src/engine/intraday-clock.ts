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
export function advanceIntraday(s: GameState, date: string, through: IntradayCheckpoint, process: (minute: IntradayCheckpoint) => void): boolean {
  if (!s.experimentalIndependentRollover || !validDate(date) || !INTRADAY_CHECKPOINTS.includes(through)) return false;
  const old = s.independentIntradayClock;
  if (old && (date < old.date || (date === old.date && through <= old.minute))) return false;
  if (old && date > old.date && (old.minute !== 1439 || Date.parse(date) - Date.parse(old.date) !== 86_400_000)) return false;
  const previous = old?.date === date ? old.minute : -1;
  for (const minute of INTRADAY_CHECKPOINTS) {
    if (minute <= previous || minute > through) continue;
    process(minute);
    s.independentIntradayClock = { date, minute };
  }
  return true;
}

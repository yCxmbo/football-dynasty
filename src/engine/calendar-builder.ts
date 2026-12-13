import type { Slot } from './types';

export interface DatedCompetitionRound {
  date: string;
  comp: string;
  round: string;
}

const DAY = 86_400_000;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

function parse(date: string): number {
  const value = Date.parse(date);
  if (!Number.isFinite(value) || new Date(value).toISOString().slice(0, 10) !== date) throw new RangeError('Invalid calendar date');
  return value;
}

/** Build one chronological timeline from absolute round dates. The week is
 * relative to the supplied Saturday anchor, not any individual league. */
export function buildCalendarSlots(rounds: readonly DatedCompetitionRound[], anchor: string): Slot[] {
  const start = parse(anchor);
  if (new Date(start).getUTCDay() !== 6) throw new RangeError('Calendar anchor must be Saturday');
  const slots = new Map<string, Slot>();
  const assigned = new Map<string, string>();
  for (const entry of rounds) {
    const time = parse(entry.date);
    const day = DAYS[new Date(time).getUTCDay()];
    if (day === 'Mon' || day === 'Fri') throw new RangeError('Unsupported calendar slot day');
    const key = JSON.stringify([entry.comp, entry.round]);
    const previous = assigned.get(key);
    if (previous !== undefined) {
      if (previous !== entry.date) throw new RangeError('Competition round assigned to multiple dates');
      continue;
    }
    assigned.set(key, entry.date);
    let slot = slots.get(entry.date);
    if (!slot) {
      slot = { index: 0, date: entry.date, week: Math.floor((time - start) / (7 * DAY)) + 1, day, entries: [] };
      slots.set(entry.date, slot);
    }
    if (slot.entries.some(e => e.comp === entry.comp)) throw new RangeError('Multiple rounds of one competition on a date');
    slot.entries.push({ comp: entry.comp, round: entry.round });
  }
  const ordered = [...slots.values()].sort((a, b) => a.date.localeCompare(b.date));
  ordered.forEach((slot, i) => { slot.index = i + 1; });
  return ordered;
}

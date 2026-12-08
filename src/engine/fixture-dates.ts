import { seasonProfile } from './season-profiles';

const DAY = 86_400_000;

/** First Saturday on or after the supplied UTC date. */
export function saturdayOnOrAfter(year: number, month: number, day: number): Date {
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + (6 - date.getUTCDay() + 7) % 7);
  return date;
}

/** Existing shared season anchor; preserved for live scheduling and old saves. */
export const sharedSeasonAnchor = (year: number) => saturdayOnOrAfter(year, 8, 8);

/** Provisional domestic anchors for independent scheduling. These are model
 * defaults, not official league fixture announcements. */
export function domesticSeasonAnchor(country: string | undefined, year: number): Date {
  const format = seasonProfile(country).format;
  if (format === 'calendar-year') {
    if (country === 'bra') return saturdayOnOrAfter(year, 4, 1);
    if (country === 'arg') return saturdayOnOrAfter(year, 1, 24);
    return saturdayOnOrAfter(year, 2, 21);
  }
  if (format === 'split-season') return saturdayOnOrAfter(year, 7, 1);
  return sharedSeasonAnchor(year);
}

/** Week one begins at the anchor; week zero is the preceding week. */
export function fixtureDate(anchor: Date, week: number, offset: number): string {
  return new Date(anchor.getTime() + ((week - 1) * 7 + offset) * DAY).toISOString().slice(0, 10);
}

/** Provisional regular-season span in weeks, including the opening weekend. */
export function domesticSeasonWeeks(country: string | undefined): number {
  if (country === 'bra') return 36;
  if (country === 'usa') return 35;
  if (country === 'arg') return 43;
  return 42;
}

export interface DomesticRoundDate { round: number; date: string }

/** Plan regular-season rounds in chronological order. When a league has more
 * rounds than weekends, use midweek slots as well. This planner does not yet
 * reserve cup dates or replace the live shared competition calendar. */
export function planDomesticRounds(country: string | undefined, year: number, rounds: number): DomesticRoundDate[] {
  if (!Number.isSafeInteger(rounds) || rounds < 0) throw new RangeError('Invalid domestic round count');
  if (rounds === 0) return [];
  const anchor = domesticSeasonAnchor(country, year);
  const weeks = domesticSeasonWeeks(country);
  const slots = Array.from({ length: weeks * 2 - 1 }, (_, i) =>
    fixtureDate(anchor, Math.floor(i / 2) + 1, i % 2 === 0 ? 0 : 4));
  if (rounds > slots.length) throw new RangeError('Too many rounds for domestic season');
  const candidates = rounds <= weeks ? slots.filter((_, i) => i % 2 === 0) : slots;
  return Array.from({ length: rounds }, (_, i) => ({
    round: i + 1,
    date: candidates[rounds === 1 ? 0 : Math.round(i * (candidates.length - 1) / (rounds - 1))],
  }));
}

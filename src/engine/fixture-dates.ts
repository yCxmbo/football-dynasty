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

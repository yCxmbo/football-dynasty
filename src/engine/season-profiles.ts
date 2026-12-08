import { windowsFor, type WindowDates, type WindowName } from './windows';

export type SeasonFormat = 'cross-year' | 'calendar-year' | 'split-season';
export interface SeasonProfile {
  format: SeasonFormat;
  primaryWindow: WindowName;
}

const CROSS_YEAR: SeasonProfile = { format: 'cross-year', primaryWindow: 'Summer' };

/** Domestic calendar metadata, independent of the shared simulation season. */
export function seasonProfile(country: string | undefined): SeasonProfile {
  switch (country) {
    case 'usa':
    case 'bra':
    case 'arg':
      return { format: 'calendar-year', primaryWindow: 'Winter' };
    case 'mex':
      return { format: 'split-season', primaryWindow: 'Summer' };
    default:
      return { ...CROSS_YEAR };
  }
}

/** Primary registration period for a domestic season labelled by its opening year.
 * Calendar-year leagues use the winter window of the preceding shared season.
 */
export function primaryRegistrationWindow(country: string | undefined, domesticYear: number): WindowDates {
  const profile = seasonProfile(country);
  const sharedYear = profile.format === 'calendar-year' ? domesticYear - 1 : domesticYear;
  return windowsFor(country, sharedYear).find(w => w.name === profile.primaryWindow)!;
}

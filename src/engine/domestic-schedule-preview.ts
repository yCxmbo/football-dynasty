import type { GameState } from './types';
import { roundsOf } from './competitions';
import { planDomesticRounds, type DomesticRoundDate } from './fixture-dates';
import { seasonProfile, type SeasonFormat } from './season-profiles';

export interface DomesticSchedulePreview {
  leagueId: string;
  country: string;
  year: number;
  format: SeasonFormat;
  rounds: DomesticRoundDate[];
}

/** Preview domestic rounds for an explicit opening year, without modifying the
 * shared live calendar. Dates are model defaults, not official schedules.
 * Reservations are caller-supplied per league, since cup participants and
 * independent competition dates are not yet known. */
export function previewDomesticSchedules(s: GameState, year: number, reserved: Readonly<Record<string, readonly string[]>> = {}): DomesticSchedulePreview[] {
  if (!Number.isSafeInteger(year) || year < 1000 || year > 9998) throw new RangeError('Invalid domestic season year');
  return s.world.leagues.map(l => ({
    leagueId: l.id,
    country: l.country,
    year,
    format: seasonProfile(l.country).format,
    rounds: planDomesticRounds(l.country, year, roundsOf(s, l.id), { reservedDates: reserved[l.id] }),
  }));
}

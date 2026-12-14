import type { GameState } from './types';
import { dateOf, usesIndependentWindows, windowEventCandidates, type WindowDates } from './windows';
import { seasonProfile } from './season-profiles';

export interface IndependentMarketEvent {
  country: string;
  key: string;
  window: 'Summer' | 'January';
  year: number;
}

/** Shared identity and recruitment classification for both automatic and
 * interactive settlement. */
export function independentMarketEvent(country: string, w: WindowDates): IndependentMarketEvent {
  const profile = seasonProfile(country);
  const year = Number(w.from.slice(0, 4)) - (profile.format !== 'calendar-year' && w.name === 'Winter' && !w.from.endsWith('-12-15') ? 1 : 0);
  return { country, key: `independent-market:${country}:${w.from}`, window: w.name === profile.primaryWindow ? 'Summer' : 'January', year };
}

/** Settle on the actual closing date, not the shared season boundary.
 * Keys deliberately omit the shared year so rollover cannot replay a window. */
export function independentMarketEvents(s: GameState): IndependentMarketEvent[] {
  const today = dateOf(s);
  const countries = new Set(s.world.leagues.map(l => l.country));
  const events: IndependentMarketEvent[] = [];
  for (const country of countries) {
    if (!usesIndependentWindows(s, country)) continue;
    for (const w of windowEventCandidates(s, country)) {
      if (w.to !== today) continue;
      const event = independentMarketEvent(country, w);
      if (!s.windowLog?.[event.key]) events.push(event);
    }
  }
  return events;
}

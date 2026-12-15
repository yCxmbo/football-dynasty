import type { GameState } from './types';
import { seasonLabel } from './types';
import { createRng } from './rng';
import { develop } from './player-development';
import { valueFor } from './world';
import { awardPremium } from './awards';
import { groupAverages } from './training';
import { isHuman } from './humans';
import { dateOf } from './windows';

/** Experimental annual development at the domestic closing boundary.
 * Use an absolute calendar year rather than the domestic opening year,
 * which differs between football calendars. Keep the marker on the player
 * so transfers cannot trigger another annual update in the same year. */
export function settleIndependentDevelopment(s: GameState, country: string, year: number): boolean {
  const date = dateOf(s);
  const calendarYear = Number(date.slice(0, 4));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || calendarYear < 1000 || calendarYear > 9999) return false;
  const leagues = s.world.leagues.filter(l => l.country === country);
  if (!leagues.length || leagues.some(l => {
    const record = s.independentDomesticSeasons?.[l.id];
    return record?.year !== year || record.finalizedYear !== year;
  })) return false;
  const ids = new Set(leagues.map(l => l.id));
  const rng = createRng(s.rngState);
  for (const p of Object.values(s.players)) {
    const club = s.clubs[p.clubId];
    if (!club?.league || club.country !== country || !ids.has(club.league)) continue;
    if ((p.independentDevelopmentYear ?? 0) >= calendarYear) continue;
    const apps = Object.values(p.independentStats ?? {}).filter(row => row.country === country && row.year === year).reduce((sum, row) => sum + row.apps, 0);
    develop(rng, p, apps);
    p.age++;
    p.independentDevelopmentYear = calendarYear;
    p.value = Math.round(valueFor(p.ability, p.potential, p.age) * awardPremium(p, seasonLabel(year)));
    if (isHuman(s, p.clubId)) {
      (p.history ??= []).push({ season: seasonLabel(year + 1), ...groupAverages(p) });
      if (p.history.length > 15) p.history.shift();
    }
    p.caStart = p.ability;
    p.progress = {};
  }
  s.rngState = rng.state();
  return true;
}

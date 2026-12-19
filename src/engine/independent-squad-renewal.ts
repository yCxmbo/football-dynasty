import type { GameState, Player } from './types';
import { createRng } from './rng';
import { archiveRetiredPlayer } from './retired-player-archive';
import { asClub, isHuman, forEachHuman } from './humans';
import { refillSquad, youthIntakeAt } from './game';
import { dateOf } from './windows';
import { retirementAge } from './retirement-plans';

/** Run after domestic years advance, and after old statistics are archived.
 * Preserve outstanding loans, and do not consume unrelated free agents.
 * The existing atomic rollover guard prevents repeated academy intake. */
export function renewIndependentSquads(s: GameState, country: string, year: number): boolean {
  const leagues = s.world.leagues.filter(l => l.country === country);
  if (!leagues.length || leagues.some(l => s.independentDomesticSeasons?.[l.id]?.year !== year)) return false;
  const ids = new Set(leagues.map(l => l.id));
  const clubs = Object.values(s.clubs).filter(c => c.country === country && c.league && ids.has(c.league));
  const clubIds = new Set(clubs.map(c => c.id));
  const calendarYear = Number(dateOf(s).slice(0, 4));
  if (!Number.isInteger(calendarYear) || calendarYear < 1000 || calendarYear > 9999) return false;
  const rng = createRng(s.rngState);
  for (const p of Object.values(s.players)) {
    if (!clubIds.has(p.clubId) || p.loan || p.preContract || p.independentDevelopmentYear !== calendarYear) continue;
    const retiring = s.experimentalIndependentRollover ? p.age >= retirementAge(p) : (p.age >= 36 || (p.age >= 33 && p.ability < 80));
    if (retiring) {
      if (!archiveRetiredPlayer(s, p.id)) return false;
    }
  }
  const noFreeAgents = new Map<string, Player[]>();
  for (const c of clubs) asClub(s, c.id, () => {
    refillSquad(s, rng, c, noFreeAgents, year);
    if (c.country === s.world.userCountry || isHuman(s, c.id)) youthIntakeAt(s, rng, c, year);
  });
  forEachHuman(s, () => {
    if (clubIds.has(s.userClubId)) s.lineup = s.lineup.filter(id => s.players[id]?.clubId === s.userClubId && s.players[id].squad === 'First team');
  });
  s.rngState = rng.state();
  return true;
}

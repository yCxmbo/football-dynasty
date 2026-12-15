import type { GameState } from './types';
import { FREE_AGENT } from './types';
import { createRng } from './rng';
import { develop } from './player-development';
import { valueFor } from './world';
import { dateOf } from './windows';
import { archiveRetiredPlayer } from './retired-player-archive';

/** Experimental annual free-agent maintenance. Share the development marker
 * with domestic settlement so a release or signing cannot cause double aging.
 * Keep the existing retirement and free-agent pool policies, but archive
 * removed players rather than discarding their career records. */
export function settleIndependentFreeAgents(s: GameState): boolean {
  if (!s.independentDomesticSeasons || !s.world.leagues.some(l => s.independentDomesticSeasons?.[l.id])) return false;
  if (Object.keys(s.pendingLive ?? {}).length) return false;
  const date = dateOf(s);
  const year = Number(date.slice(0, 4));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || year < 1000 || year > 9999) return false;
  if ((s.independentFreeAgentYear ?? 0) >= year) return false;
  const rng = createRng(s.rngState);
  const eligible = Object.values(s.players).filter(p => p.clubId === FREE_AGENT && !p.loan && !p.preContract);
  for (const p of eligible) {
    if ((p.independentDevelopmentYear ?? 0) >= year) continue;
    develop(rng, p, 0);
    p.age++;
    p.independentDevelopmentYear = year;
    p.value = valueFor(p.ability, p.potential, p.age);
    p.caStart = p.ability;
    p.progress = {};
  }
  eligible.sort((a, b) => b.ability - a.ability || a.id.localeCompare(b.id));
  for (const [i, p] of eligible.entries()) {
    if (p.age >= 31 || i >= 120) archiveRetiredPlayer(s, p.id);
  }
  s.rngState = rng.state();
  s.independentFreeAgentYear = year;
  return true;
}

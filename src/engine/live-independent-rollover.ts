import { cancelConflictingTestimonials } from './testimonials';
import type { GameState } from './types';
import { prepareIndependentRollovers } from './independent-rollover-controller';
import { dateOf } from './windows';

/** Require all domestic and continental ledgers before enabling the live
 * integration. Partial opt-in cannot safely replace the global season reset. */
export function hasIndependentLiveCalendar(s: GameState): boolean {
  return s.experimentalIndependentRollover === true &&
    s.world.leagues.length > 0 &&
    s.world.leagues.every(l => !!s.independentDomesticSeasons?.[l.id]) &&
    Object.values(s.comps).filter(c => c.kind === 'continental').every(c => !!s.independentContinentalSeasons?.[c.id]);
}

/** Call outside the squad index and human-manager swap scopes. The root
 * object identity is retained for existing engine callers. */
export function installIndependentRollovers(s: GameState): boolean {
  if (!hasIndependentLiveCalendar(s) || Object.keys(s.pendingLive ?? {}).length) return false;
  const date = dateOf(s);
  const result = prepareIndependentRollovers(s);
  if (result.state === s) return false;
  Object.assign(s, result.state);
  s.today = date;
  cancelConflictingTestimonials(s);
  return true;
}

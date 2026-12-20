import { registerIndependentRetirement } from './independent-retirement';
import type { GameState, RetiredPlayerArchive } from './types';
import { removePlayer } from './index';
import { forEachHuman } from './humans';
import { dateOf } from './windows';
import { currentRetirementPlan } from './retirement-plans';

/** Preserve both completed and still-open statistical buckets at retirement.
 * Legacy totals overlap independent totals and are deliberately stored apart.
 * Outstanding loan and pre-contract obligations prevent retirement. */
export function archiveRetiredPlayer(s: GameState, playerId: string): boolean {
  const p = s.players[playerId];
  const date = dateOf(s);
  if (!p || p.loan || p.preContract || s.retiredPlayerArchive?.[playerId] ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date))) return false;
  const snapshot: RetiredPlayerArchive = {
    playerId, name: p.name, nationality: p.nationality, position: p.pos,
    age: p.age, clubId: p.clubId, retiredOn: date,
    career: structuredClone(p.career),
    independentCareer: structuredClone([...(p.independentCareer ?? []), ...Object.values(p.independentStats ?? {})]),
    current: structuredClone(p.current),
    ...(currentRetirementPlan(s, p) ? { retirementPlan: structuredClone(p.retirementPlan!) } : {}),
    ...(p.careerMilestones ? { careerMilestones: structuredClone(p.careerMilestones) } : {}),
    ...(p.awards ? { awards: [...p.awards] } : {}),
    ...(p.intl ? { international: structuredClone(p.intl) } : {}),
  };
  (s.retiredPlayerArchive ??= {})[playerId] = snapshot;
  registerIndependentRetirement(s,p,snapshot);
  removePlayer(s, p);
  forEachHuman(s, () => {
    s.lineup = s.lineup.filter(id => id !== playerId);
  });
  return true;
}

import type { GameState, Player } from './types';
import { POS_GROUP } from './ratings';
import { currentRetirementPlan } from './retirement-plans';

export interface SuccessionNeed {
  group: string;
  vacancies: number;
  ability: number;
}

/** Project the manager's positional depth after confirmed retirements only.
 * A well-covered position does not create an extra recruitment requirement. */
export function successionNeeds(s: GameState, squad: readonly Player[], targets: Record<string, number>): SuccessionNeed[] {
  if (!s.experimentalIndependentRollover) return [];
  const counts = new Map<string, number>();
  const departures = new Map<string, Player[]>();
  for (const p of squad) {
    if (p.squad !== 'First team') continue;
    const group = POS_GROUP[p.pos];
    if (currentRetirementPlan(s, p)) {
      const list = departures.get(group) ?? [];
      list.push(p);
      departures.set(group, list);
    } else counts.set(group, (counts.get(group) ?? 0) + 1);
  }
  return [...departures].flatMap(([group, list]) => {
    const vacancies = Math.min(list.length, Math.max(0, (targets[group] ?? 0) - (counts.get(group) ?? 0)));
    return vacancies ? [{ group, vacancies, ability: Math.max(...list.map(p => p.ability)) }] : [];
  }).sort((a, b) => b.vacancies - a.vacancies || b.ability - a.ability || a.group.localeCompare(b.group));
}

/** Academy prospects must be close enough to contribute now and have
 * sufficient upside. Financial checks and roster limits belong to the caller. */
export function academySuccessors(squad: readonly Player[], need: SuccessionNeed, average: number): Player[] {
  return squad.filter(p => p.squad !== 'First team' && p.age >= 18 && p.age <= 21 &&
    !p.loan && !p.preContract && POS_GROUP[p.pos] === need.group &&
    p.ability >= Math.max(average - 15, need.ability - 18) &&
    p.potential >= need.ability - 8)
    .sort((a, b) => (b.ability * 2 + b.potential) - (a.ability * 2 + a.potential) || a.id.localeCompare(b.id));
}

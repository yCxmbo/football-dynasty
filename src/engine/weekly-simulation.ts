import type { GameState } from './types';

/** Claim global weekly work once per chronological shared simulation week.
 * Match-specific finance and competition advancement remain separate. */
export function claimWeeklySimulation(s: Pick<GameState, 'year' | 'weeklySimulation'>, week: number): boolean {
  const last = s.weeklySimulation;
  if (last?.year === s.year && last.week >= week) return false;
  s.weeklySimulation = { year: s.year, week };
  return true;
}

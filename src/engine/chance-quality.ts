import type { Instructions } from './instructions';

/** Relative shot volume at a fixed expected-goal budget. Neutral tactics retain the baseline. */
export function tacticalShotVolume(mine?: Partial<Instructions>, theirs?: Partial<Instructions>): number {
  let volume = 1;
  if (mine?.finalThird === 'patient') volume *= 0.82;
  if (mine?.finalThird === 'shoot') volume *= 1.22;
  if (mine?.onWin === 'counter' && theirs?.line === 'high') volume *= 0.92;
  if (mine?.finalThird === 'patient' && theirs?.block === 'low') volume *= 0.94;
  return volume;
}

/** Redistribute the open-play xG budget across shots without changing its expectation.
 * Clamp the probability for longer simulation steps and extreme mismatches. */
export function openPlayShotProfile(xg: number, baseline: number, volume: number) {
  const budget = Math.max(0, Math.min(1, xg));
  const probability = Math.max(budget, Math.min(1, baseline * volume));
  return { probability, quality: probability > 0 ? budget / probability : 0 };
}

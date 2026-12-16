import type { GameState, Player } from './types';

/** Existing condition recovery formula, in points per elapsed day. */
export function recoveryOf(p: Player, extra: number): number {
  return Math.max(2.5, 5.5 + (p.attributes['Natural Fitness'] - 10) * 0.35 - Math.max(0, p.age - 30) * 0.3 + extra);
}

/** Recover one elapsed day, not the entire interval to the next match.
 * TV-shifted fixtures are still simulated on their nominal slot; defer
 * recovery until after their effective date. No future recovery is credited. */
export function applyDailyRecovery(s: GameState, date: string, extras: Readonly<Record<string, number>>): boolean {
  if (!s.experimentalIndependentRollover) return false;
  const time = Date.parse(date);
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== date) return false;
  if ((s.independentRecoveryDate ?? '') >= date) return false;
  const late = new Set<string>();
  for (const f of s.fixtures) {
    if (!f.result || !f.tv?.shift) continue;
    const nominal = Date.parse(f.date);
    if (nominal < time && time <= nominal + f.tv.shift * 86_400_000) {
      late.add(f.homeId);
      late.add(f.awayId);
    }
  }
  for (const p of Object.values(s.players)) {
    if (p.condition === undefined || p.condition >= 100 || late.has(p.clubId)) continue;
    p.condition = Math.min(100, Math.round(p.condition + recoveryOf(p, extras[p.clubId] ?? 0)));
  }
  s.independentRecoveryDate = date;
  return true;
}

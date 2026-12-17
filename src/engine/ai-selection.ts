import type { Fixture, GameState, Player } from './types';

const DAY = 86_400_000;

/** Count nearby fixtures by effective calendar date, excluding the current
 * fixture. The result is a small bounded rotation pressure, not a hard ban. */
export function aiRotationPressure(s: GameState, clubId: string, fixture: Fixture): number {
  const now = Date.parse(fixture.date) + (fixture.tv?.shift ?? 0) * DAY;
  if (!Number.isFinite(now)) return 0;
  let pressure = 0;
  for (const f of s.fixtures) {
    if (f.id === fixture.id || (f.homeId !== clubId && f.awayId !== clubId)) continue;
    const delta = (Date.parse(f.date) + (f.tv?.shift ?? 0) * DAY - now) / DAY;
    if ((delta < 0 && delta >= -3 && f.result) || (delta > 0 && delta <= 3 && !f.result)) pressure++;
    if (pressure >= 2) return 2;
  }
  return pressure;
}

/** Keep ability and positional suitability dominant, but prefer fresh
 * alternatives when the schedule is crowded. Keepers have lower rotation
 * pressure because their match workload differs from outfield players. */
export function aiSelectionFactor(p: Player, pressure: number): number {
  const fatigue = Math.max(0, Math.min(100, Math.round(p.trainingFatigue ?? 0)));
  const condition = Math.max(0, Math.min(100, Math.round(p.condition ?? 100)));
  const congestion = Math.max(0, Math.min(2, pressure));
  const penalty = fatigue * 0.002 + congestion * Math.max(0, 90 - condition) * 0.002;
  return Math.max(0.65, 1 - penalty * (p.pos === 'GK' ? 0.35 : 1));
}

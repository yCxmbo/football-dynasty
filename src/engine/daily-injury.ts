import type { GameState, Player } from './types';

const DAY = 86_400_000;
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);

/** Convert the old match-slot severity scale to an initial calendar estimate.
 * Keep injuredFor as an approximate severity/availability indicator. */
export function setInjuryDeadline(s: GameState, p: Player, date: string, days = p.injuredFor * 3): void {
  if (!s.experimentalIndependentRollover || p.injuredFor <= 0 || !Number.isFinite(Date.parse(date))) return;
  p.injuryReturnOn = iso(Date.parse(date) + Math.max(1, Math.round(days)) * DAY);
}

export function rehabilitateDaily(s: GameState, date: string): void {
  if (!s.experimentalIndependentRollover || !Number.isFinite(Date.parse(date))) return;
  for (const p of Object.values(s.players)) {
    if (p.injuredFor <= 0) { delete p.injuryReturnOn; continue; }
    if (!p.injuryReturnOn) setInjuryDeadline(s, p, date);
    if (!p.injuryReturnOn) continue;
    const remaining = Math.ceil((Date.parse(p.injuryReturnOn) - Date.parse(date)) / DAY);
    p.injuredFor = Math.max(0, Math.ceil(remaining / 3));
    if (!p.injuredFor) {
      delete p.injuryReturnOn;
      if (p.injury && !p.injury.rushed) delete p.injury;
    }
  }
}

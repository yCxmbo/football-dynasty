import type { GameState, Player } from './types';
import { dateOf } from './windows';

const DAY = 86_400_000;
export interface PlayerAdaptation {
  country: string;
  joinedOn: string;
  settlesOn: string;
}

/** Only actual moves between known domestic systems start a settling period.
 * Previous competitive experience reduces the duration; nationality is not
 * used as a proxy for language skills or cultural compatibility. */
export function recordPlayerMove(s: GameState, p: Player, fromId: string, returning = false): void {
  if (!s.experimentalIndependentRollover || fromId === p.clubId) return;
  const from = s.clubs[fromId]?.country, to = s.clubs[p.clubId]?.country;
  if (!from || !to) { delete p.adaptation; return; }
  if (from === to) return;
  if (returning) { delete p.adaptation; return; }
  const joinedOn = dateOf(s), time = Date.parse(joinedOn);
  if (!Number.isFinite(time)) { delete p.adaptation; return; }
  const familiar = [...(p.independentCareer ?? []), ...Object.values(p.independentStats ?? {})]
    .some(row => row.country === to && row.apps > 0);
  const days = familiar ? 30 : 75;
  p.adaptation = { country: to, joinedOn, settlesOn: new Date(time + days * DAY).toISOString().slice(0, 10) };
}

/** Remaining fraction of a finite settling period; old saves remain neutral. */
export function settlingLoad(p: Player, date: string): number {
  const a = p.adaptation;
  if (!a) return 0;
  const start = Date.parse(a.joinedOn), end = Date.parse(a.settlesOn), now = Date.parse(date);
  if (![start, end, now].every(Number.isFinite) || end <= start || now < start || now >= end) return 0;
  return (end - now) / (end - start);
}

export const adaptationDevelopmentFactor = (p: Player, date: string): number => 1 - 0.10 * settlingLoad(p, date);

/** Small collective coordination effect; no permanent ability changes. */
export function adaptationMatchFactor(players: readonly Player[], date: string): number {
  if (!players.length) return 1;
  return 1 - 0.04 * players.reduce((sum, p) => sum + settlingLoad(p, date), 0) / players.length;
}

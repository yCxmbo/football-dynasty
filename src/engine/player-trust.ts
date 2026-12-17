import type { GameState, Player } from './types';

export interface PlayerTrust { score: number; updatedOn: string }
export function playerTrust(s: GameState, playerId: string): number {
  return s.playerTrust?.[playerId]?.score ?? 50;
}

export function adjustPlayerTrust(s: GameState, p: Player, delta: number, date: string): void {
  if (!s.experimentalIndependentRollover || p.clubId !== s.userClubId || !Number.isFinite(delta)) return;
  (s.playerTrust ??= {})[p.id] = { score: Math.max(0, Math.min(100, playerTrust(s,p.id) + delta)), updatedOn: date };
}

/** Small daily drift toward neutral; persistent negative morale slowly erodes trust.
 * Only current players are updated, and manager-specific history follows the manager. */
export function progressPlayerTrust(s: GameState, date: string): void {
  if (!s.experimentalIndependentRollover || (s.playerTrustDate ?? '') >= date) return;
  for (const [id, entry] of Object.entries(s.playerTrust ?? {})) {
    const p = s.players[id];
    if (!p) { delete s.playerTrust![id]; continue; }
    if (p.clubId !== s.userClubId) continue;
    const delta = p.morale === 'low' ? -0.12 : p.morale === 'high' ? 0.08 : (50-entry.score)*0.005;
    adjustPlayerTrust(s,p,delta,date);
  }
  s.playerTrustDate = date;
}

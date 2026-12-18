import { teammateBond, teammateConflict } from './dressing-room-influence';
import type { GameState, Player } from './types';
import { dateOf } from './windows';

const DAY = 86_400_000;
export const MEDIATION_THRESHOLD = 0.3;
export const MEDIATION_COOLDOWN = 7;

export interface MediationRecord {
  date: string;
  clubId: string;
  players: [string, string];
  before: number;
  after: number;
}

export function mediationCooldown(g: GameState): number {
  const elapsed = (Date.parse(dateOf(g)) - Date.parse(g.lastMediation?.date ?? '')) / DAY;
  return Number.isFinite(elapsed) ? Math.max(0, MEDIATION_COOLDOWN - Math.floor(elapsed)) : 0;
}

/** Validate on the live draft as well as in the UI. */
export function mediationBlocked(g: GameState, aId: string, bId: string): string | undefined {
  if (!g.experimentalIndependentRollover) return 'Mediation requires an independent career.';
  const a = g.players[aId], b = g.players[bId];
  if (!a || !b || aId === bId || a.clubId !== g.userClubId || b.clubId !== g.userClubId ||
      a.squad !== 'First team' || b.squad !== 'First team') return 'Select two current first-team players.';
  if (!Number.isFinite(Date.parse(dateOf(g)))) return 'Mediation is not available today.';
  if (mediationCooldown(g) > 0) return 'A mediation was held recently.';
  if (teammateConflict(a, b) < MEDIATION_THRESHOLD) return 'No significant conflict between these players.';
  if (teammateBond(a, b) >= 1) return 'Friendship is already at maximum.';
  return undefined;
}

function setBond(p: Player, otherId: string, score: number, previousDay: string) {
  const prior = p.teammateBonds?.clubId === p.clubId ? p.teammateBonds : undefined;
  // Do not consume today's scheduled friendship update or erase other relationships.
  p.teammateBonds = { clubId: p.clubId, date: prior?.date ?? previousDay, scores: { ...prior?.scores, [otherId]: score } };
}

/** A constructive meeting strengthens the mutual bond, but does not promise
 * playing time or remove existing dissatisfaction. One meeting per manager per week. */
export function mediateTeammates(g: GameState, aId: string, bId: string): boolean {
  if (mediationBlocked(g, aId, bId)) return false;
  const a = g.players[aId], b = g.players[bId], today = dateOf(g);
  const before = teammateConflict(a, b);
  const professionalism = Math.min(a.hidden?.professionalism ?? 10, b.hidden?.professionalism ?? 10);
  const gain = 12 + Math.max(0, Math.min(8, (professionalism - 1) * 8 / 19));
  const score = Math.min(100, teammateBond(a, b) * 100 + gain);
  const yesterday = new Date(Date.parse(today) - DAY).toISOString().slice(0, 10);
  setBond(a, bId, score, yesterday);
  setBond(b, aId, score, yesterday);
  g.lastMediation = { date: today, clubId: g.userClubId, players: [aId, bId], before, after: teammateConflict(a, b) };
  return true;
}

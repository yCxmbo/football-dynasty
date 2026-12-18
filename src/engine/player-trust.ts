import { careerPersonality } from './career-personality';
import { teammateBond } from './dressing-room-influence';
import type { GameState, Player } from './types';

export interface PlayerTrust { score: number; updatedOn: string }
export function playerTrust(s: GameState, playerId: string): number {
  return s.playerTrust?.[playerId]?.score ?? 50;
}

export function adjustPlayerTrust(s: GameState, p: Player, delta: number, date: string): void {
  if (!s.experimentalIndependentRollover || p.clubId !== s.userClubId || !Number.isFinite(delta)) return;
  (s.playerTrust ??= {})[p.id] = { score: Math.max(0, Math.min(100, playerTrust(s,p.id) + delta)), updatedOn: date };
}

/** A team meeting is less personal than a private talk. Existing trust affects
 * receptiveness; loyal players take a disappointing meeting a little less personally. */
export function meetingTrustEffects(p: Player, trust: number, good: number, bad: number, demanding: boolean) {
  const closeness = (Math.max(0, Math.min(100, trust)) - 50) / 50;
  const professionalism = Math.max(1, Math.min(20, p.hidden?.professionalism ?? 10.5));
  const character = demanding ? (professionalism - 10.5) / 9.5 * 0.08 : 0;
  return {
    good: Math.max(0.05, Math.min(0.95, good + 0.12 * closeness + character)),
    bad: Math.max(0, Math.min(0.8, bad - 0.06 * closeness - character / 2)),
    reward: 2,
    penalty: -3 * (1 - (careerPersonality(p).loyalty - 10.5) / 9.5 * 0.25),
  };
}

export function squadManagerTrust(s: GameState): number | undefined {
  const squad = Object.values(s.players).filter(p => p.clubId === s.userClubId && p.squad === 'First team');
  return squad.length ? squad.reduce((sum, p) => sum + playerTrust(s, p.id), 0) / squad.length : undefined;
}

/** Calculate from one snapshot: friends and influential teammates gradually
 * pull a player's opinion toward their own. No influence across clubs or squads. */
export function peerTrustInfluence(s: GameState): Map<string, number> {
  const squad = Object.values(s.players).filter(p => p.clubId === s.userClubId && p.squad === 'First team').sort((a,b) => a.id.localeCompare(b.id));
  const scores = new Map(squad.map(p => [p.id, playerTrust(s,p.id)]));
  return new Map(squad.map(p => {
    let weighted = 0, total = 0;
    for (const q of squad) {
      if (p.id === q.id) continue;
      const bond = teammateBond(p,q);
      const weight = bond * (q.age >= 23 && (q.attributes?.Leadership ?? 10) >= 16 ? 2 : 1);
      weighted += weight * (scores.get(q.id)! - scores.get(p.id)!);
      total += weight;
    }
    return [p.id, Math.max(-0.18, Math.min(0.18, 0.004 * weighted / Math.max(1,total)))];
  }));
}

/** Small daily drift toward neutral; persistent negative morale slowly erodes trust.
 * Only current players are updated, and manager-specific history follows the manager. */
export function progressPlayerTrust(s: GameState, date: string): void {
  if (!s.experimentalIndependentRollover || (s.playerTrustDate ?? '') >= date) return;
  const peer = peerTrustInfluence(s);
  const processed = new Set<string>();
  for (const [id, entry] of Object.entries(s.playerTrust ?? {})) {
    const p = s.players[id];
    if (!p) { delete s.playerTrust![id]; continue; }
    if (p.clubId !== s.userClubId) continue;
    const delta = p.morale === 'low' ? -0.12 : p.morale === 'high' ? 0.08 : (50-entry.score)*0.005;
    adjustPlayerTrust(s,p,delta + (peer.get(id) ?? 0),date);
    processed.add(id);
  }
  // An untracked player begins at neutral, and can form an opinion through friends.
  for (const [id, delta] of peer) if (!processed.has(id) && Math.abs(delta) > 1e-9) adjustPlayerTrust(s,s.players[id],delta,date);
  s.playerTrustDate = date;
}

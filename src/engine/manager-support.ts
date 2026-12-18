import { playerTrust } from './player-trust';
import type { GameState, Player } from './types';

export type ManagerStance = 'supportive' | 'neutral' | 'opposed';
export type UnrestLevel = 'stable' | 'strained' | 'crisis';
export interface ManagerUnrestState {
  clubId: string;
  date: string;
  level: UnrestLevel;
  streak: number;
  notifiedLevel: UnrestLevel;
  lastAlertOn?: string;
  lastAlertLevel?: UnrestLevel;
}

const RANK: Record<UnrestLevel, number> = { stable: 0, strained: 1, crisis: 2 };
const DAY = 86_400_000;

export function managerStance(trust: number): ManagerStance {
  return trust >= 65 ? 'supportive' : trust <= 35 ? 'opposed' : 'neutral';
}

function weight(p: Player): number {
  return p.captain ? 3 : p.age >= 23 && (p.attributes?.Leadership ?? 10) >= 16 ? 2 : 1;
}

/** First-team opinion, weighted by the influence of captains and senior leaders. */
export function managerSupport(s: GameState) {
  const counts: Record<ManagerStance, number> = { supportive: 0, neutral: 0, opposed: 0 };
  const weights: Record<ManagerStance, number> = { supportive: 0, neutral: 0, opposed: 0 };
  const stances = new Map<string, ManagerStance>();
  for (const p of Object.values(s.players)) {
    if (p.clubId !== s.userClubId || p.squad !== 'First team') continue;
    const stance = managerStance(playerTrust(s,p.id));
    stances.set(p.id, stance);
    counts[stance]++;
    weights[stance] += weight(p);
  }
  const total = weights.supportive + weights.neutral + weights.opposed;
  const oppositionShare = total ? weights.opposed / total : 0;
  const level: UnrestLevel = counts.opposed >= 4 && oppositionShare >= 0.45 ? 'crisis'
    : counts.opposed >= 3 && oppositionShare >= 0.25 ? 'strained' : 'stable';
  return { counts, weights, stances, oppositionShare, level };
}

/** Report only sustained opposition. A dated receipt protects replay/reload;
 * one warning per escalation, with a 14-day cooldown between new episodes. */
export function progressManagerUnrest(s: GameState, date: string): UnrestLevel | undefined {
  if (!s.experimentalIndependentRollover || !Number.isFinite(Date.parse(date))) return undefined;
  const previous = s.managerUnrest?.clubId === s.userClubId ? s.managerUnrest : undefined;
  if (previous && previous.date >= date) return undefined;
  const { level } = managerSupport(s);
  const consecutive = previous && Date.parse(date) - Date.parse(previous.date) === DAY && previous.level === level;
  const streak = level === 'stable' ? 0 : consecutive ? previous.streak + 1 : 1;
  const next: ManagerUnrestState = {
    clubId: s.userClubId, date, level, streak,
    notifiedLevel: level === 'stable' ? 'stable' : previous?.notifiedLevel ?? 'stable',
    lastAlertOn: previous?.lastAlertOn, lastAlertLevel: previous?.lastAlertLevel,
  };
  s.managerUnrest = next;
  if (streak < 3 || RANK[level] <= RANK[next.notifiedLevel]) return undefined;
  const daysSince = next.lastAlertOn ? (Date.parse(date) - Date.parse(next.lastAlertOn)) / DAY : Infinity;
  if (daysSince < 14 && RANK[level] <= RANK[next.lastAlertLevel ?? 'stable']) return undefined;
  next.notifiedLevel = level;
  next.lastAlertOn = date;
  next.lastAlertLevel = level;
  return level;
}

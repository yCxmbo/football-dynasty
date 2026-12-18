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
  let weightedTrust = 0;
  for (const p of Object.values(s.players)) {
    if (p.clubId !== s.userClubId || p.squad !== 'First team') continue;
    const trust = playerTrust(s,p.id);
    const stance = managerStance(trust);
    stances.set(p.id, stance);
    counts[stance]++;
    weights[stance] += weight(p);
    weightedTrust += weight(p) * trust;
  }
  const total = weights.supportive + weights.neutral + weights.opposed;
  const oppositionShare = total ? weights.opposed / total : 0;
  const level: UnrestLevel = counts.opposed >= 4 && oppositionShare >= 0.45 ? 'crisis'
    : counts.opposed >= 3 && oppositionShare >= 0.25 ? 'strained' : 'stable';
  return { counts, weights, stances, oppositionShare, level, authority: total ? weightedTrust / total : 50 };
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

export const CRISIS_PERFORMANCE_DAYS = 7;
export const CRISIS_BOARD_DAYS = 14;

export interface CrisisEffects {
  days: number;
  matchFactor: number;
  moralePressure: number;
  boardPenalty: number;
}

/** Apply small, reversible consequences only after sustained crisis.
 * Live support is rechecked so a successful intervention or squad change
 * removes the penalty immediately, not on the next daily receipt. */
export function crisisEffects(s: GameState, support?: ReturnType<typeof managerSupport>): CrisisEffects {
  const unrest = s.managerUnrest;
  const days = s.experimentalIndependentRollover && unrest && unrest.clubId === s.userClubId &&
    unrest.level === 'crisis' && (support ?? managerSupport(s)).level === 'crisis' ? unrest.streak : 0;
  if (days >= CRISIS_BOARD_DAYS) return { days, matchFactor: 0.98, moralePressure: -0.10, boardPenalty: 8 };
  if (days >= CRISIS_PERFORMANCE_DAYS) return { days, matchFactor: 0.99, moralePressure: -0.05, boardPenalty: 0 };
  return { days, matchFactor: 1, moralePressure: 0, boardPenalty: 0 };
}

/** Only the first crossing of the two-week crisis threshold issues a board warning. */
export function boardCrisisEscalated(previous: ManagerUnrestState | undefined, current: ManagerUnrestState | undefined): boolean {
  return !!current && current.level === 'crisis' && current.streak >= CRISIS_BOARD_DAYS &&
    (!previous || previous.clubId !== current.clubId || previous.level !== 'crisis' || previous.streak < CRISIS_BOARD_DAYS);
}

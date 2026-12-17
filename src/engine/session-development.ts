import { ATTRIBUTE_GROUPS, attributeWeight } from './ratings';
import type { SessionType, Player, Intensity } from './types';

export interface DailySessionRecord { date: string; sessions: SessionType[]; intensity: Intensity }

const groups: Partial<Record<SessionType, readonly string[]>> = {
  technical: ATTRIBUTE_GROUPS.Technical,
  fitness: ATTRIBUTE_GROUPS.Physical.filter(a => a !== 'Natural Fitness'),
  tactical: ['Positioning', 'Decisions', 'Anticipation', 'Teamwork', 'Off the Ball', 'Concentration', 'Vision'],
  setpieces: ['Corners', 'Free Kicks', 'Penalties', 'Heading', 'Crossing', 'Positioning'],
  matchprep: ['Decisions', 'Concentration', 'Teamwork', 'Composure', 'Positioning'],
};

const credit: Record<SessionType, number> = { technical: 1, fitness: 0.8, tactical: 0.8, setpieces: 0.6, matchprep: 0.4, recovery: 0, rest: 0, match: 0.5 };

/** Relative growth opportunity; no attribute training on pure rest days.
 * Scale is provisional, with a cap for unusually heavy custom schedules. */
export function sessionGrowthFactor(record: DailySessionRecord): number {
  return Math.min(2, record.sessions.reduce((sum, session) => sum + credit[session], 0)) *
    ({ low: 0.8, normal: 1, high: 1.2 }[record.intensity]);
}

/** Prefer attributes relevant to the actual session and player's position.
 * Match experience uses the default positional pool. */
export function sessionAttributePool(p: Player, sessions: readonly SessionType[]): string[] {
  return sessions.flatMap(session => {
    const attrs = session === 'technical' && p.pos === 'GK'
      ? [...ATTRIBUTE_GROUPS.Goalkeeping, 'Passing', 'First Touch']
      : groups[session] ?? [];
    return attrs.filter(a => attributeWeight(a, p.pos) > 0 && Number.isFinite(p.attributes[a]));
  });
}

export function recordTrainingSessions(sessions: readonly SessionType[], date: string, intensity: Intensity, matchDay: boolean, recoveryDay: boolean): DailySessionRecord {
  return { date, intensity, sessions: matchDay ? ['match'] : recoveryDay ? ['recovery'] : sessions.filter(s => s !== 'match') };
}

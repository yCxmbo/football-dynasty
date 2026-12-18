import { careerPersonality } from './career-personality';
import { contractSeasonYear } from './contract-years';
import type { GameState, Player } from './types';

export type CareerAmbitionKind = 'playing-time' | 'higher-level' | 'contract-security' | 'winning-form';
export type AmbitionStatus = 'pending' | 'on-track' | 'unmet';
export interface CareerAmbition {
  clubId: string;
  kind: CareerAmbitionKind;
  target: number;
  startedOn: string;
  reviewedOn: string;
  assessedOn: string;
  status: AmbitionStatus;
}
export interface AmbitionContext { games: number; form: number; expectedShare: number; competitiveFixtureIds?: ReadonlySet<string> }
const DAY = 86_400_000;
const REVIEW_DAYS = 28;
const GRACE_DAYS = 14;
const daysBetween = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / DAY;

function choose(s: GameState, p: Player, ctx: AmbitionContext): Pick<CareerAmbition, 'kind' | 'target'> {
  const { ambition, loyalty } = careerPersonality(p);
  const season = contractSeasonYear(s,p.clubId);
  const reputation = s.clubs[p.clubId].reputation;
  if (!p.loan && p.contractEnd <= season && (p.age >= 27 || loyalty >= 14)) {
    return { kind:'contract-security', target:season+1 };
  }
  if (ambition >= 16 && reputation < 90 && p.ability >= 60 + reputation*1.1 + 12) {
    return { kind:'higher-level', target:Math.min(100,reputation+5) };
  }
  if (p.age <= 23 || (ctx.expectedShare <= 0.3 && ambition >= 13)) {
    return { kind:'playing-time', target:Math.max(0.35,ctx.expectedShare) };
  }
  if (ambition >= 13) return { kind:'winning-form', target:0.35 };
  return { kind:'playing-time', target:Math.max(0.2,ctx.expectedShare) };
}

/** Use prior competitive minutes only; friendlies and matches on the assessment date
 * cannot satisfy a competitive playing-time ambition. Injured players are not penalized. */
function assess(s: GameState, p: Player, date: string, goal: CareerAmbition, ctx: AmbitionContext): AmbitionStatus {
  switch (goal.kind) {
    case 'contract-security': return p.contractEnd >= goal.target ? 'on-track' : 'unmet';
    case 'higher-level': return s.clubs[p.clubId].reputation >= goal.target ? 'on-track' : 'unmet';
    case 'winning-form': return ctx.games < 4 ? 'pending' : ctx.form >= goal.target ? 'on-track' : 'unmet';
    case 'playing-time': {
      if (ctx.games < 4 || p.injuredFor > 0) return 'pending';
      const minutes = (p.developmentAppearances ?? []).reduce((sum, a) => {
        const age = daysBetween(a.date,date);
        return age >= 1 && age <= 28 && !a.friendly && (!ctx.competitiveFixtureIds || ctx.competitiveFixtureIds.has(a.fixtureId)) ? sum + Math.min(90,a.minutes) : sum;
      },0);
      return minutes >= ctx.games * 90 * goal.target ? 'on-track' : 'unmet';
    }
  }
}

/** Monthly review, daily assessment. Unmet goals retain their target and start date
 * when the chosen ambition is unchanged, so the grace period cannot reset indefinitely. */
export function progressCareerAmbition(s: GameState, p: Player, date: string, ctx: AmbitionContext): number {
  if (!s.experimentalIndependentRollover || p.squad !== 'First team' || !s.clubs[p.clubId]?.league ||
      !Number.isFinite(Date.parse(date))) return 0;
  let goal = p.careerAmbition?.clubId === p.clubId ? p.careerAmbition : undefined;
  if (goal && goal.assessedOn >= date) return ambitionPressure(goal,date);
  if (!goal || daysBetween(goal.reviewedOn,date) >= REVIEW_DAYS) {
    const next = choose(s,p,ctx);
    const unchanged = !!goal && goal.kind === next.kind && goal.status !== 'on-track';
    goal = {
      ...next, ...(unchanged && goal ? { target:goal.target, startedOn:goal.startedOn } : { startedOn:date }),
      clubId:p.clubId, reviewedOn:date, assessedOn:date, status:'pending',
    };
  }
  const status = assess(s,p,date,goal,ctx);
  p.careerAmbition = { ...goal, status, assessedOn:date };
  return ambitionPressure(p.careerAmbition,date);
}

/** Small, bounded contribution to existing dissatisfaction; never creates a promise. */
export function ambitionPressure(goal: CareerAmbition, date: string): number {
  if (goal.status === 'pending') return 0;
  if (goal.status === 'on-track') return -0.08;
  return daysBetween(goal.startedOn,date) >= GRACE_DAYS ? 0.15 : 0;
}

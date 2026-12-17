import { recordTrainingSessions } from './session-development';
import type { GameState, Player, Training, SessionType, Day } from './types';
import { isHuman } from './humans';
import { dailyTrainingLoad } from './daily-training';

const DAY = 86_400_000;
const DAYS: Day[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
type Context = { matchDay: boolean; recoveryDay: boolean; upcoming: number; congested: boolean };

export function aiTrainingPlan(squad: readonly Player[], context: Context): Training {
  const fit = squad.filter(p => p.injuredFor <= 0);
  const meanCondition = fit.length ? fit.reduce((sum, p) => sum + (p.condition ?? 100), 0) / fit.length : 100;
  const meanFatigue = fit.length ? fit.reduce((sum, p) => sum + (p.trainingFatigue ?? 0), 0) / fit.length : 0;
  const light = context.congested || meanCondition < 80 || meanFatigue >= 25;
  let sessions: SessionType[] = ['technical', 'tactical'];
  if (context.matchDay) sessions = ['match'];
  else if (context.recoveryDay) sessions = ['recovery'];
  else if (context.upcoming <= 1) sessions = ['matchprep'];
  else if (light) sessions = ['recovery', 'technical'];
  else if (context.upcoming >= 3) sessions = ['fitness', 'technical'];
  const week = Object.fromEntries(DAYS.map(day => [day, sessions])) as Training['week'];
  const individualLoad: NonNullable<Training['individualLoad']> = {};
  for (const p of squad) if (p.age >= 32 || (p.condition ?? 100) < 75 || (p.trainingFatigue ?? 0) >= 35) individualLoad[p.id] = 'light';
  return { week, intensity: light ? 'low' : 'normal', focus: {}, individualLoad };
}

/** Batch once per simulated date; index squads and fixtures in one pass
 * rather than scanning the whole world separately for each club. */
export function applyDailyAITraining(s: GameState, date: string): number {
  if (!s.experimentalIndependentRollover) return 0;
  const time = Date.parse(date);
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== date) return 0;
  const squads = new Map<string, Player[]>();
  for (const p of Object.values(s.players)) {
    if (!s.clubs[p.clubId] || isHuman(s, p.clubId) || p.squad !== 'First team' || (s.independentTrainingDates?.[p.clubId] ?? '') >= date) continue;
    const list = squads.get(p.clubId) ?? [];
    list.push(p); squads.set(p.clubId, list);
  }
  if (!squads.size) return 0;
  const contexts = new Map<string, Context>();
  const counts = new Map<string, number>();
  for (const f of s.fixtures) {
    const delta = (Date.parse(f.date) - time) / DAY + (f.tv?.shift ?? 0);
    if (delta < -1 || delta > 6) continue;
    for (const clubId of [f.homeId, f.awayId]) {
      if (!squads.has(clubId)) continue;
      const ctx = contexts.get(clubId) ?? { matchDay: false, recoveryDay: false, upcoming: Infinity, congested: false };
      if (delta === 0) ctx.matchDay = true;
      if (delta === -1 && f.result) ctx.recoveryDay = true;
      if (delta > 0 && !f.result) ctx.upcoming = Math.min(ctx.upcoming, delta);
      if (delta >= 0) counts.set(clubId, (counts.get(clubId) ?? 0) + 1);
      contexts.set(clubId, ctx);
    }
  }
  let processed = 0;
  const day = DAYS[new Date(time).getUTCDay()];
  for (const [clubId, squad] of squads) {
    if ((s.independentTrainingDates?.[clubId] ?? '') >= date) continue;
    const ctx = contexts.get(clubId) ?? { matchDay: false, recoveryDay: false, upcoming: Infinity, congested: false };
    ctx.congested = (counts.get(clubId) ?? 0) >= 2;
    const plan = aiTrainingPlan(squad, ctx);
    const updates = squad.map(p => ({ p, fatigue: dailyTrainingLoad(plan, p, day, ctx.matchDay, ctx.recoveryDay) }));
    for (const { p, fatigue } of updates) p.trainingFatigue = fatigue;
    (s.independentTrainingSessions ??= {})[clubId] = recordTrainingSessions(plan.week[day], date, plan.intensity, ctx.matchDay, ctx.recoveryDay);
    (s.independentTrainingDates ??= {})[clubId] = date;
    processed++;
  }
  return processed;
}

import {movementTrainingWeek} from './movement-training';
import {roleTrainingWeek} from './role-familiarity';
import { recordTrainingSessions } from './session-development';
import type { Day, GameState, Player, Training } from './types';
import {medicalTrainingFactor} from './medical-plans';
import { individualLoad } from './training-load';

const DAYS: Day[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const clamp = (n: number) => Math.max(0, Math.min(100, n));

/** Move only training workload to daily processing. Match condition recovery
 * and injury duration still use their existing match-slot mechanisms. */
export function dailyTrainingLoad(t: Training, p: Player, day: Day, matchDay: boolean, recoveryDay: boolean, medicalFactor=1): number {
  const fatigue = clamp(p.trainingFatigue ?? 0);
  if (p.injuredFor > 0) return clamp(fatigue - 8 / 7);
  if (matchDay) return clamp(fatigue * 0.94);
  if (recoveryDay) return clamp(fatigue * 0.94 - 3);
  const sessions = t.week[day] ?? [];
  const load = sessions.reduce((n, session) => n + (session === 'fitness' ? 2 : session === 'match' || session === 'rest' || session === 'recovery' ? 0 : 1), 0);
  const rest = sessions.filter(session => session === 'rest' || session === 'recovery').length;
  const intensity = { low: 0.7, normal: 1, high: 1.3 }[t.intensity];
  const tolerance = 0.85 + Math.max(1, Math.min(20, p.attributes['Natural Fitness'] ?? 10)) * 0.015;
  const stress = load * intensity * individualLoad(t, p) * medicalFactor / tolerance * (1 + (100 - clamp(p.condition ?? 100)) / 200);
  return clamp(fatigue * 0.94 + stress - 6 / 7 - rest * 2);
}

/** Apply one club's scheduled workload once per date, using actual fixtures
 * instead of assuming that every Saturday is a matchday. */
export function applyDailyTraining(s: GameState, clubId: string, date: string, squad: Player[]): boolean {
  if (!s.experimentalIndependentRollover || s.userClubId !== clubId) return false;
  const time = Date.parse(date);
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== date) return false;
  if ((s.independentTrainingDates?.[clubId] ?? '') >= date) return false;
  const yesterday = new Date(time - 86_400_000).toISOString().slice(0, 10);
  const matchDay = s.fixtures.some(f => f.date === date && (f.homeId === clubId || f.awayId === clubId));
  const recoveryDay = s.fixtures.some(f => f.date === yesterday && !!f.result && (f.homeId === clubId || f.awayId === clubId));
  const day = DAYS[new Date(time).getUTCDay()];
  const updates = squad.filter(p => p.clubId === clubId && p.squad === 'First team').map(p => ({ p, fatigue: dailyTrainingLoad(s.training, p, day, matchDay, recoveryDay,medicalTrainingFactor(s,p,date)) }));
  for (const { p, fatigue } of updates) p.trainingFatigue = fatigue;
  const record=recordTrainingSessions(s.training.week[day] ?? [], date, s.training.intensity, matchDay, recoveryDay);
  const actual=record.sessions.filter(x=>x==='tactical').length,scheduled=Object.values(s.training.week).flat().filter(x=>x==='tactical').length;
  if(actual&&scheduled){movementTrainingWeek(s,squad,actual/scheduled);roleTrainingWeek(s,squad,actual/scheduled);}
  (s.independentTrainingSessions ??= {})[clubId] = record;
  (s.independentTrainingDates ??= {})[clubId] = date;
  return true;
}

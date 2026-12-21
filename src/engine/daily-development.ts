import { progressCommunication } from './player-communication';
import { adaptationDevelopmentFactor } from './player-adaptation';
import { pruneDevelopmentAppearances } from './playing-time-development';
import { sessionAttributePool, sessionGrowthFactor, type DailySessionRecord } from './session-development';
import type { GameState, Player } from './types';
import { abilityTracker, POSITION_WEIGHTS, POS_GROUP } from './ratings';
import { ROLE_BY_ID } from './roles';
import { createRng } from './rng';

export interface DailyDevelopmentInput { factor: number; focus?: string; session?: DailySessionRecord }

/** Approximate the old 0.6 annual in-season growth share over 365 days.
 * Fractional credit survives rest days, transfers and save reloads. */
export function dailyDevelopmentCredit(p: Player, factor: number): number {
  if (p.age > 28 || p.ability >= p.potential || p.injuredFor > 0 || !Number.isFinite(factor)) return 0;
  const rate = p.age <= 21 ? 0.2 : p.age <= 24 ? 0.16 : 0.1;
  const fatigue = Math.max(0, Math.min(100, p.trainingFatigue ?? 0));
  return (p.potential - p.ability) * rate * (0.6 / 365) *
    Math.max(0, Math.min(3, factor)) * (0.7 + p.hidden.professionalism / 33) * (1 - fatigue * 0.005);
}

/** Use a player/date-specific RNG, leaving world and match RNG untouched.
 * An attribute increment may change rounded CA by zero or more than one;
 * charge at least one credit and never exceed potential. */
export function developDailyPlayer(p: Player, date: string, input: DailyDevelopmentInput): void {
  if (p.age > 28 || p.ability >= p.potential) { delete p.dailyDevelopmentCredit; return; }
  const session = input.session?.date === date ? input.session : undefined;
  const factor = input.factor * (session ? sessionGrowthFactor(session) : 1);
  if (p.injuredFor > 0 || factor <= 0) return;
  let credit = Math.min(10, (p.dailyDevelopmentCredit ?? 0) + dailyDevelopmentCredit(p, factor));
  if (credit >= 1) {
    let hash = 2166136261;
    for (const ch of p.id + ':' + date) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
    const rng = createRng(hash);
    const g = POSITION_WEIGHTS[POS_GROUP[p.pos]];
    const focus = input.focus?.startsWith('role:') ? ROLE_BY_ID[input.focus.slice(5)]?.keys ?? [] : input.focus ? [input.focus] : [];
    const relevant = session ? sessionAttributePool(p, session.sessions) : [];
    const preferred = relevant.length ? focus.filter(a => relevant.includes(a)) : focus;
    const pool = relevant.length ? [...preferred, ...preferred, ...relevant, ...relevant.filter(a => g.key.includes(a))] : [...focus, ...focus, ...g.key, ...g.key, ...g.imp, 'Decisions', 'Composure', 'Anticipation'];
    const ab = abilityTracker(p.attributes, p.pos);
    for (let attempts = 0; credit >= 1 && attempts < 30 && p.ability < p.potential; attempts++) {
      const attr = rng.pick(pool);
      if (!Number.isFinite(p.attributes[attr]) || p.attributes[attr] >= 20) continue;
      ab.change(attr, 1);
      const cost = Math.max(1, ab.ability - p.ability);
      if (ab.ability > p.potential || cost > credit) { ab.change(attr, -1); continue; }
      p.attributes[attr]++;
      p.ability = ab.ability;
      (p.progress ??= {})[attr] = (p.progress[attr] ?? 0) + 1;
      credit -= cost;
    }
  }
  p.dailyDevelopmentCredit = credit;
}

/** One date receipt per player prevents duplicate growth on phase retry. */
export function applyDailyDevelopment(s: GameState, date: string, input: (p: Player) => DailyDevelopmentInput): number {
  const time = Date.parse(date);
  if (!s.experimentalIndependentRollover || !Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== date) return 0;
  if ((s.independentDevelopmentDate ?? '') >= date) return 0;
  let processed = 0;
  for (const p of Object.values(s.players)) {
    if (!s.clubs[p.clubId] || (p.dailyDevelopmentOn ?? '') >= date) continue;
    progressCommunication(s, p, date);
    pruneDevelopmentAppearances(p, date);
    const training = input(p);
    developDailyPlayer(p, date, { ...training, factor: training.factor * adaptationDevelopmentFactor(p, date) });
    p.dailyDevelopmentOn = date;
    processed++;
  }
  s.independentDevelopmentDate = date;
  return processed;
}

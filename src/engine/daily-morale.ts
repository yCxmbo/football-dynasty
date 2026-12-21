import { progressAdaptationMentoring } from './adaptation-mentoring';
import { progressCareerAmbition } from './career-ambitions';
import { dressingRoomInfluence, progressTeammateBonds } from './dressing-room-influence';
import { careerPersonality, ambitionPlayingTimePressure, loyaltyPressure } from './career-personality';
import { playerTrust } from './player-trust';
import { isHuman, otherCtx } from './humans';
import type { GameState, Player } from './types';
import { ROLE_SHARE } from './negotiation';
import { recentDevelopmentMinutes } from './playing-time-development';

const DAY = 86_400_000;
export interface MoraleContext {
  games: number;
  form: number;
  expectedShare: number;
  atmosphere: number;
  support: number;
  trust?: number;
  teammateInfluence?: number;
  crisisPressure?: number;
  ambitionPressure?: number;
}

export function dailyMoralePressure(p: Player, date: string, ctx: MoraleContext): number {
  let pressure = 0.12 + Math.max(-1, Math.min(1, ctx.form)) * 0.24;
  pressure += (Math.max(0, Math.min(100, ctx.atmosphere)) - 50) / 250;
  pressure += Math.max(0, Math.min(1, ctx.support)) * 0.15;
  pressure += ((ctx.trust ?? 50) - 50) * 0.003;
  if (p.injuredFor > 0) pressure -= 0.2;
  else if (ctx.games >= 4) {
    const share = recentDevelopmentMinutes(p, date) / (ctx.games * 90);
    if (share < ctx.expectedShare - 0.2) pressure -= 0.5;
    else if (share >= ctx.expectedShare && share >= 0.3) pressure += 0.12;
  }
  pressure += Math.max(-0.12, Math.min(0.12, ctx.teammateInfluence ?? 0));
  pressure += Math.max(-0.10, Math.min(0, ctx.crisisPressure ?? 0));
  pressure -= Math.max(0, (p.trainingFatigue ?? 0) - 25) * 0.008;
  if (p.brokenPromises) pressure -= 0.15;
  return Math.max(-0.8, Math.min(0.8, pressure));
}

/** Store gradual pressure separately from the public three-state morale.
 * Direct match and conversation changes remain authoritative. */
export function progressDailyMorale(p: Player, date: string, ctx: MoraleContext): void {
  const prior = p.dailyMorale;
  let credit = prior?.observed === p.morale ? prior.credit : 0;
  credit = Math.max(-5, Math.min(5, credit + dailyMoralePressure(p, date, ctx)));
  if (credit >= 3) {
    if (p.morale === 'low') p.morale = 'ok';
    else if (p.morale === 'ok') p.morale = 'high';
    credit = 0;
  } else if (credit <= -3) {
    if (p.morale === 'high') p.morale = 'ok';
    else if (p.morale === 'ok') p.morale = 'low';
    credit = 0;
  }
  p.dailyMorale = { observed: p.morale, credit };
  progressDailyDissatisfaction(p, date, ctx);
}

/** One world receipt per date. Build form and squad rankings in batches,
 * use only results before the effective fixture date, and preserve RNG. */
export function applyDailyMorale(s: GameState, date: string, extras: Readonly<Record<string, { atmosphere: number; support: number; crisisPressure?: number }>> = {}, onEscalation?: (p: Player, stage: ReturnType<typeof dissatisfactionStage>) => void): number {
  const now = Date.parse(date);
  if (!s.experimentalIndependentRollover || !Number.isFinite(now) || new Date(now).toISOString().slice(0,10) !== date || (s.independentMoraleDate ?? '') >= date) return 0;
  const results = new Map<string, { games: number; form: number; fixtureIds: Set<string> }>();
  for (const f of s.fixtures) {
    if (!f.result || f.comp === 'friendly') continue;
    const age = (now - Date.parse(f.date)) / DAY - (f.tv?.shift ?? 0);
    if (age < 1 || age > 28) continue;
    for (const [id, side] of [[f.homeId,0],[f.awayId,1]] as const) {
      const row = results.get(id) ?? { games: 0, form: 0, fixtureIds: new Set<string>() };
      row.games++;
      row.fixtureIds.add(f.id);
      row.form += f.result.winnerId ? (f.result.winnerId === id ? 1 : -1) : Math.sign(f.result.score[side] - f.result.score[1-side]);
      results.set(id,row);
    }
  }
  const squads = new Map<string, Player[]>();
  for (const p of Object.values(s.players)) {
    if (!s.clubs[p.clubId] || p.squad !== 'First team') continue;
    const list = squads.get(p.clubId) ?? [];
    list.push(p); squads.set(p.clubId,list);
  }
  let count = 0;
  for (const [id, squad] of squads) {
    squad.sort((a,b) => b.ability-a.ability || a.id.localeCompare(b.id));
    const recent = results.get(id) ?? { games: 0, form: 0, fixtureIds: new Set<string>() };
    const atmosphere = extras[id]?.atmosphere ?? (50 + 40 * squad.reduce((sum,p) => sum + (p.morale === 'high' ? 1 : p.morale === 'low' ? -1 : 0),0) / squad.length);
    const support = extras[id]?.support ?? 0.25;
    progressTeammateBonds(squad, date, s.year);
    progressAdaptationMentoring(squad, date, id === s.userClubId ? s.mentoring : otherCtx(s,id)?.mentoring);
    const influence = dressingRoomInfluence(squad, s.year);
    const human = isHuman(s,id);
    squad.forEach((p,i) => {
      const previousScore = p.dailyDissatisfaction?.score ?? 0;
      const context = { games:recent.games, form:recent.games ? recent.form/recent.games : 0, expectedShare:p.terms?.role ? ROLE_SHARE[p.terms.role] : i<11 ? 0.6 : i<16 ? 0.3 : 0.1 };
      const ambitionPressure = human ? progressCareerAmbition(s,p,date,{ ...context, competitiveFixtureIds:recent.fixtureIds }) : 0;
      progressDailyMorale(p,date,{ ...context, atmosphere,support,ambitionPressure,crisisPressure:extras[id]?.crisisPressure,teammateInfluence:influence.get(p.id),trust:id === s.userClubId ? playerTrust(s,p.id) : otherCtx(s,id)?.playerTrust?.[p.id]?.score });
      const stage = dissatisfactionEscalation(previousScore, p.dailyDissatisfaction?.score ?? 0);
      if (stage) onEscalation?.(p, stage);
      count++;
    });
  }
  s.independentMoraleDate = date;
  return count;
}

/** Daily pressure is independent of direct morale changes and legacy requests. */
export function progressDailyDissatisfaction(p: Player, date: string, ctx: MoraleContext): void {
  const prior = p.dailyDissatisfaction;
  if (prior && prior.date >= date) return;
  const personality = careerPersonality(p);
  let delta = p.morale === 'low' ? 1 : p.morale === 'high' ? -1.5 : -0.5;
  if (p.injuredFor <= 0 && ctx.games >= 4) {
    const share = recentDevelopmentMinutes(p, date) / (ctx.games * 90);
    delta += share < ctx.expectedShare - 0.2 ? ambitionPlayingTimePressure(personality.ambition) : share >= ctx.expectedShare ? -1 : 0;
  }
  delta += (50 - (ctx.trust ?? 50)) / 50;
  delta += Math.max(-0.08, Math.min(0.15, ctx.ambitionPressure ?? 0));
  if (p.brokenPromises) delta += 0.5;
  delta = loyaltyPressure(personalityDissatisfactionDelta(delta, p.hidden?.professionalism), personality.loyalty);
  p.dailyDissatisfaction = { score: Math.max(0, Math.min(100, (prior?.score ?? 0) + delta)), date };
}

export function dissatisfactionStage(score: number): 'satisfied' | 'concerned' | 'unhappy' | 'complaint' | 'transfer-request-risk' {
  return score >= 90 ? 'transfer-request-risk' : score >= 75 ? 'complaint' : score >= 50 ? 'unhappy' : score >= 25 ? 'concerned' : 'satisfied';
}

/** Only notify on upward crossings of actionable thresholds. */
export function dissatisfactionEscalation(previous: number, current: number): ReturnType<typeof dissatisfactionStage> | undefined {
  if (current < 50 || current <= previous || dissatisfactionStage(previous) === dissatisfactionStage(current)) return undefined;
  return dissatisfactionStage(current);
}

/** Professionalism moderates reactions without changing promised playing time. */
export function personalityDissatisfactionDelta(delta: number, professionalism?: number): number {
  const trait = typeof professionalism === 'number' && Number.isFinite(professionalism) ? Math.max(1, Math.min(20, professionalism)) : 10.5;
  const patience = (trait - 10.5) / 9.5;
  return delta * (delta > 0 ? 1 - 0.25 * patience : 1 + 0.25 * patience);
}

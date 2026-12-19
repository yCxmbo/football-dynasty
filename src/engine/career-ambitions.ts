import { careerPersonality } from './career-personality';
import { contractSeasonYear } from './contract-years';
import type { GameState, Player } from './types';

export type CareerAmbitionKind = 'playing-time' | 'higher-level' | 'contract-security' | 'winning-form' | 'league-title' | 'continental-qualification' | 'domestic-cup' | 'goal-contributions' | 'match-ratings' | 'clean-sheets';
export type AmbitionStatus = 'pending' | 'on-track' | 'unmet';
export interface CareerAmbition {
  clubId: string;
  kind: CareerAmbitionKind;
  target: number;
  startedOn: string;
  reviewedOn: string;
  assessedOn: string;
  status: AmbitionStatus;
  progress?: number;
  seasonGoal?: { country: string; leagueId: string; year: number; competitionIds: string[]; settledOn?: string };
}
export interface AmbitionContext { games: number; form: number; expectedShare: number; competitiveFixtureIds?: ReadonlySet<string> }
const DAY = 86_400_000;
const REVIEW_DAYS = 28;
const GRACE_DAYS = 14;
const daysBetween = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / DAY;

function choose(s: GameState, p: Player, ctx: AmbitionContext): Pick<CareerAmbition, 'kind' | 'target' | 'seasonGoal'> {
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
  const club = s.clubs[p.clubId];
  const league = s.world?.leagues?.find(l => l.id === club.league && l.tier === 1);
  const record = league && s.independentDomesticSeasons?.[league.id];
  if (league && record && record.finalizedYear !== record.year &&
      !s.domesticCompetitionArchive?.[league.country]?.[record.year]) {
    const competitionIds = (s.world?.continental ?? []).filter(def => (def.places[league.country] ?? 0) > 0).map(def => def.id);
    const seasonGoal = { country:league.country, leagueId:league.id, year:record.year, competitionIds };
    if (ambition >= 18 && reputation >= 88) return { kind:'league-title', target:record.year, seasonGoal };
    const mainCup = s.world?.cups?.find(c => c.main && c.country === league.country && c.tiers.includes(league.tier));
    if (ambition >= 17 && loyalty >= 14 && reputation >= 78 && mainCup &&
        !s.domesticCupArchive?.[mainCup.id]?.[record.year] && !s.cups?.[mainCup.id]?.winner && !s.cups?.[mainCup.id]?.exits?.[p.clubId]) {
      return { kind:'domestic-cup', target:record.year, seasonGoal:{...seasonGoal, competitionIds:[mainCup.id]} };
    }
    if (ambition >= 16 && reputation >= 72 && competitionIds.length) return { kind:'continental-qualification', target:record.year, seasonGoal };
  }
  if (ambition >= 14 && ctx.expectedShare >= 0.5 && p.pos) {
    if (p.pos === 'GK') return { kind:'clean-sheets', target:1/3 };
    if (p.pos === 'ST' || p.pos === 'LW' || p.pos === 'RW' || p.pos === 'AM') return { kind:'goal-contributions', target:p.pos === 'ST' ? 0.45 : 0.30 };
    return { kind:'match-ratings', target:6.8 };
  }
  if (ambition >= 13) return { kind:'winning-form', target:0.35 };
  return { kind:'playing-time', target:Math.max(0.2,ctx.expectedShare) };
}

/** Use prior competitive minutes only; friendlies and matches on the assessment date
 * cannot satisfy a competitive playing-time ambition. Injured players are not penalized. */
function assess(s: GameState, p: Player, date: string, goal: CareerAmbition, ctx: AmbitionContext): AmbitionStatus {
  switch (goal.kind) {
    case 'league-title': case 'continental-qualification': case 'domestic-cup': return goal.status;
    case 'goal-contributions': case 'match-ratings': case 'clean-sheets': return goal.status;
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

/** Season outcomes are tied to the original domestic year, not a live table or
 * a continental competition's (potentially different) opening year. */
function seasonOutcome(s: GameState, p: Player, goal: CareerAmbition): AmbitionStatus | undefined {
  const season = goal.seasonGoal;
  if (!season) return undefined;
  const { country, leagueId, year, competitionIds } = season;
  const archive = s.domesticCompetitionArchive?.[country]?.[year];
  if (goal.kind === 'league-title') {
    const champion = archive?.champions[leagueId];
    const rows = archive?.standings[leagueId];
    if (archive?.year === year && champion && rows?.some(r => r.clubId === p.clubId) && rows.some(r => r.clubId === champion)) {
      return champion === p.clubId ? 'on-track' : 'unmet';
    }
  } else if (goal.kind === 'domestic-cup') {
    const id = competitionIds[0];
    const cup = s.domesticCupArchive?.[id]?.[year];
    if (cup?.year === year && cup.country === country && cup.competitionId === id && cup.state.winner &&
        cup.matches.some(m => m.homeId === p.clubId || m.awayId === p.clubId)) {
      return cup.state.winner === p.clubId ? 'on-track' : 'unmet';
    }
  } else if (goal.kind === 'continental-qualification') {
    let exact = 0, newer = 0;
    for (const id of competitionIds) {
      const qualifications = [
        s.independentContinentalSeasons?.[id]?.qualification,
        ...Object.values(s.continentalCompetitionArchive?.[id] ?? {}).map(a => a.qualification),
      ].filter(q => q !== undefined);
      const matching = qualifications.filter(q => q.sourceYears[country] === year);
      if (matching.some(q => q.entrants.includes(p.clubId))) return 'on-track';
      if (matching.length) exact++;
      else if (qualifications.some(q => q.sourceYears[country] > year)) newer++;
    }
    if (competitionIds.length && exact === competitionIds.length) return 'unmet';
    if (competitionIds.length && exact + newer === competitionIds.length) return 'pending';
  }
  // Missing or skipped historical data must never create a failure.
  if (contractSeasonYear(s,p.clubId) >= year + 2) return 'pending';
  return undefined;
}

function personalGoal(kind: CareerAmbitionKind) {
  return kind === 'goal-contributions' || kind === 'match-ratings' || kind === 'clean-sheets';
}

/** Metrics are based only on recorded competitive appearances at the current
 * club from the previous 28 days. Old saves lacking match metrics stay neutral. */
function performanceValue(p: Player, goal: CareerAmbition, date: string, ctx: AmbitionContext): number | undefined {
  if (p.injuredFor > 0 || ctx.games < 4) return undefined;
  const eligible = (p.developmentAppearances ?? []).filter(a => {
    const age = daysBetween(a.date,date);
    return age >= 1 && age <= 28 && !a.friendly && a.performance?.clubId === p.clubId &&
      (!ctx.competitiveFixtureIds || ctx.competitiveFixtureIds.has(a.fixtureId)) &&
      (goal.kind !== 'clean-sheets' || a.minutes >= 60);
  });
  const minutes = eligible.reduce((sum,a) => sum+a.minutes,0);
  if (eligible.length < 3 || minutes < 270) return undefined;
  if (goal.kind === 'clean-sheets') return eligible.filter(a => a.performance!.cleanSheet).length / eligible.length;
  if (goal.kind === 'goal-contributions') return eligible.reduce((sum,a) => sum+a.performance!.goals+a.performance!.assists,0)*90/minutes;
  return eligible.reduce((sum,a) => sum+a.performance!.rating*a.minutes,0)/minutes;
}

/** Monthly review, daily assessment. Unmet goals retain their target and start date
 * when the chosen ambition is unchanged, so the grace period cannot reset indefinitely. */
export function progressCareerAmbition(s: GameState, p: Player, date: string, ctx: AmbitionContext): number {
  if (!s.experimentalIndependentRollover || p.squad !== 'First team' || !s.clubs[p.clubId]?.league ||
      !Number.isFinite(Date.parse(date))) return 0;
  let goal = p.careerAmbition?.clubId === p.clubId ? p.careerAmbition : undefined;
  if (goal && goal.assessedOn >= date) return ambitionPressure(goal,date);
  if (goal?.seasonGoal && (!goal.seasonGoal.settledOn || daysBetween(goal.seasonGoal.settledOn,date) < REVIEW_DAYS)) {
    const outcome = goal.seasonGoal.settledOn ? undefined : seasonOutcome(s,p,goal);
    const status = outcome ?? goal.status;
    p.careerAmbition = { ...goal, status, assessedOn:date,
      reviewedOn:daysBetween(goal.reviewedOn,date) >= REVIEW_DAYS ? date : goal.reviewedOn,
      seasonGoal:{ ...goal.seasonGoal, ...(outcome !== undefined ? {settledOn:date} : {}) } };
    return ambitionPressure(p.careerAmbition,date);
  }
  if (!goal || goal.seasonGoal || daysBetween(goal.reviewedOn,date) >= REVIEW_DAYS) {
    const next = choose(s,p,ctx);
    const unchanged = !!goal && !goal.seasonGoal && !next.seasonGoal && goal.kind === next.kind && goal.status !== 'on-track';
    goal = {
      ...next, ...(unchanged && goal ? { target:goal.target, startedOn:goal.startedOn } : { startedOn:date }),
      clubId:p.clubId, reviewedOn:date, assessedOn:date, status:'pending',
    };
  }
  const outcome = goal.seasonGoal ? seasonOutcome(s,p,goal) : undefined;
  const progress = personalGoal(goal.kind) ? performanceValue(p,goal,date,ctx) : undefined;
  const status = goal.seasonGoal ? outcome ?? 'pending' : personalGoal(goal.kind)
    ? progress === undefined ? 'pending' : progress >= goal.target ? 'on-track' : 'unmet'
    : assess(s,p,date,goal,ctx);
  p.careerAmbition = { ...goal, status, assessedOn:date,
    ...(goal.seasonGoal && outcome !== undefined ? { seasonGoal:{...goal.seasonGoal, settledOn:date} } : {}) };
  if (progress === undefined) delete p.careerAmbition.progress;
  else p.careerAmbition.progress = progress;
  return ambitionPressure(p.careerAmbition,date);
}

/** Small, bounded contribution to existing dissatisfaction; never creates a promise. */
export function ambitionPressure(goal: CareerAmbition, date: string): number {
  if (goal.status === 'pending') return 0;
  if (goal.status === 'on-track') return -0.08;
  return daysBetween(goal.startedOn,date) >= GRACE_DAYS ? 0.15 : 0;
}

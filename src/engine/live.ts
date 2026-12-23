import {recordScoreState,type MatchScoreStates} from './opposition-score-state';
import {recordTacticalPeriod} from './tactical-performance';
import {createAutomation,evaluateAutomation,pauseAutomation,manualAutomation,recordAutomationMinute,remapAutomationXi,resolvedAutomationPhases,snapshotAutomationPhases,type AutomationPlan,type LiveAutomation} from './tactical-automation';
import { positionalMovement, normalizeMovementPolicy, type MovementPolicy } from './positional-movement';
import { roleMovement } from './role-movement';
import { effectOf, styleFactor, WEATHER_WORD, type Conditions } from './weather';
import { pName } from './namesakes';
import { normalizeOppositionInstructions, oppositionInstructionEffects, oppositionScorerFactor, OPP_INSTRUCTION_LIMIT, OPP_INSTR_IDS, type OppInstr } from './opposition-plan';
export type {OppInstr} from './opposition-plan';
import { restartAttackFactor, restartDefenceFactor, restartReceiverFactor, restartCounterFactor } from './restart-layout';
import { aerial, cornerFactor, cornerRecipientWeight, cornerExecution, defensiveCornerFactor, cornerCounterRisk, counterRisk, freeKickFactor, freeKickRecipientWeight, freeKickExecution, defensiveFreeKickFactor, throwInProfile, throwReceiverWeight, orderedTakers, specialistReceiverFactor, specialistDefenceFactor, specialistCounterCover, DEFAULT_ROUTINES, routineKey, routineLearningFactor, cornerRoutineForSide, hasCornerVariants, restartRoutineForSide, hasRestartVariants, hasAttackingThrowRoutine, type CornerSide, type RoutineKind, type Routines } from './routines';
import { partnershipMap, unitCohesion, type PartnershipMap } from './partnerships';
import {phaseKnowledge,phaseReadiness,phaseReadinessFactor,type PhaseKnowledge} from './phase-familiarity';
import { learnedRoleFactor, roleKnowledge, type RoleKnowledge } from './role-familiarity';
import { normalizedPhasePlans, phaseFormation, phaseRoleAt, phaseRoleField, phaseRolesInXiOrder, type PhaseRolePlan, type RolePhase } from './phase-roles';
import { bestRoles, fixRoles, instrEffect, ROLE_BY_ID, roleFactor, roleStars, slotShape, type SlotRole } from './roles';
import { chooseAIFormation } from './ai-formation';
import { identityFor, identityPlan } from './ai-identity';
import { lineupTransitions, transitionModifiers, type TransitionKnowledge } from './transition-training';
import { pressingPlanEffects, resolvePressingPlan, type PressingPlan, type PressingPolicy } from './pressing-traps';
import { pressingCapacity, pressingAdjustment, transitionExposure, passingPressure } from './pressing';
import { openPlayShotProfile, tacticalShotVolume } from './chance-quality';
import { advancedRouteEffects, hasAdvancedRoutes, routeOutlets } from './build-up';
import { adaptToMatch, aiInstructions, instructionEffects, withDefaults, type Instructions } from './instructions';
/* Minute-by-minute match engine. Every match runs through it: the user's match is ticked live
   (so substitutions change the outcome), every other match is ticked straight to full time.
   A LiveMatch is plain data so it can sit in React state and be cloned cheaply. */
import { fitFor, layoutOf, isFormation, formationLabel, improveLineup, ROLE, shapeMap, slotsOf, type Formation, type MatchMods } from './match';
import { POS_GROUP, clamp } from './ratings';
import { createRng, type Rng } from './rng';
import type { ChanceSource, SetPieceOutcome, MatchAnalysis, MatchEvent, MatchResult, Player, PlayerRating } from './types';

const KEY_ATTRS = ['Finishing', 'Passing', 'Aggression', 'Composure', 'Penalties', 'One on Ones', 'Reflexes', 'Stamina', 'Natural Fitness', 'Free Kicks', 'Corners', 'Leadership', 'Heading'] as const;
export interface Snap {
  partnerships?: PartnershipMap;
  roleKnowledge?: RoleKnowledge;
  phaseKnowledge?:PhaseKnowledge;
  id: string; name: string; number: number; pos: string; positions: Player['positions']; ability: number; morale: Player['morale'];
  attrs: Record<(typeof KEY_ATTRS)[number], number>; injuryProneness: number; condition: number;
  /** Character: big-match temperament, this match's form (consistency), a leader, a hothead. */ bigMatches?: number; form?: number; leader?: boolean; hothead?: boolean;
  /** Suitability (0–5 stars) per role, worked out from his full attributes when first needed. */ rs?: Record<string, number>;
  /** Full attributes (for role suitability). */ fa?: Record<string, number>;
}
/** The attributes the engine reads. A player who has them all is read directly (the engine never writes to them);
    otherwise a copy fills the gaps with 10. */
function keyAttrs(a: Record<string, number>) {
  let full = true;
  for (const k of KEY_ATTRS) if (a[k] === undefined) { full = false; break; }
  if (full) return a as Snap['attrs'];
  const o = {} as Snap['attrs'];
  for (const k of KEY_ATTRS) o[k] = a[k] ?? 10;
  return o;
}
export const snap = (p: Player): Snap => ({
  id: p.id, name: p.name, number: p.number, pos: p.pos, positions: p.positions, ability: p.ability, morale: p.morale,
  attrs: keyAttrs(p.attributes), injuryProneness: p.hidden.injuryProneness, condition: p.condition ?? 100,
  bigMatches: p.hidden.bigMatches, leader: (p.attributes.Leadership ?? 0) >= 16 && p.age >= 23, hothead: (p.attributes.Aggression ?? 0) >= 15 && p.hidden.professionalism <= 9,
  rs: {}, fa: p.attributes,
  ...(partnershipMap(p) ? { partnerships: { ...partnershipMap(p) } } : {}),
  ...(roleKnowledge(p) ? { roleKnowledge: structuredClone(roleKnowledge(p)) } : {}),
  ...(phaseKnowledge(p)?{phaseKnowledge:structuredClone(phaseKnowledge(p))}:{}),
});

/** A player's suitability for a role, cached on his match snapshot. */
export function starsFor(p: Snap, role: string) {
  const rs = (p.rs ??= {});
  let v = rs[role];
  if (v === undefined) v = rs[role] = p.fa ? roleStars({ attributes: p.fa }, role) : 2.5;
  return v;
}

interface Perf { base: number; goals: number; assists: number; saves: number; card?: 'yellow' | 'red'; onAt: number; offAt?: number; injured?: boolean }
type SideKey = 'home' | 'away';
export interface SetPieceTakers { pen?: string; fk?: string; corner?: string }
export interface LiveSide extends PhaseRolePlan { automation?:LiveAutomation; pressingPlan?: PressingPlan; pressingOverride?: boolean; pressingBase?: PressingPolicy; movementPolicy?: MovementPolicy; transitionKnowledge?: TransitionKnowledge; managerKey?: string; /** "Never give up": a little more threat from 75′ while behind (dynamics.ts). */ resolve?: number; formation: Formation; xi: Array<string | null>; bench: string[]; subsUsed: number; boost: number; injury: number; user: boolean; name: string; /** Style tilt: attack and defence multipliers. */ atk?: number; def?: number; /** Team talks count this much more. */ talk?: number; /** The captain (else the best leader on the pitch) and chosen set-piece takers. */ captain?: string; takers?: SetPieceTakers; /** Team instructions (computer-run sides change theirs with the score). */ instr?: Instructions; /** Role and duty per slot. */ roles?: SlotRole[]; /** Shape without the ball, if different. */ defFormation?: Formation; attFormation?: Formation; /** Man-marked by the opponent: gets fewer chances. */ marked?: string; /** Your set-piece routines. */ routines?: Routines; /** A touchline shout in effect, and the minute of the last one. */ shout?: { kind: ShoutKind; until: number; factor: number; fouls: number }; lastShout?: number; /** Opposition instructions the other side has put on this side's players. */ instrOn?: Record<string, OppInstr>; /** Older in-progress matches used a permanent tight-mark boost cost. */ oppositionDynamic?:boolean }
export interface LiveMatch {
  /** Minutes added at the end of the second half (set when 90 is reached). */
  added?: number;
  rng: number; minute: number; done: boolean; neutral: boolean; knockout: boolean; venue: string; derby?: string; /** The referee (cards and penalties scale with his strictness). */ referee?: { name: string; strictness: number };
  home: LiveSide; away: LiveSide;
  score: [number, number]; pens?: [number, number]; events: MatchEvent[]; order: number;
  /** A shootout you are taking part in, kick by kick (see shootout functions below). */ shootout?: Shootout;
  /** Matchday weather and pitch, if known. */
  cond?: Conditions;
  /** Minutes per tick: AI_STEP for computer-only matches, 1 (default) for yours. */
  step?: number;
  /** Team talks given by the user (before kickoff, at half-time). */
  talks?: { pre?: TalkTone; ht?: TalkTone };
  stats: { shots: [number, number]; onTarget: [number, number]; xg: [number, number]; corners: [number, number]; fouls: [number, number]; possession: number; passAcc: [number, number] };
  players: Record<string, Snap>; perf: Record<string, Perf>;
  /** Which side each squad member belongs to. */
  sideOf: Record<string, SideKey>;
  /** Recorded for your matches: xG by minute and where each shot came from. */
  analysis?: MatchAnalysis;
  /** Compact score-state observations for both sides, retained for detailed AI matches too. */
  scoreStates?: MatchScoreStates;
}

export const MAX_SUBS = 5;
/** Minutes per tick for matches between computer-run clubs (every chance is scaled to the step). */
export const AI_STEP = 3;
/** Chances are spread over a typical match length (90 plus about four added minutes), so added time doesn't add goals. */
const MATCH_MINUTES = 94;
/** Added time from the second half's stoppages: goals, substitutions, cards and injuries (2 to 7 minutes). */
function addedTime(lm: LiveMatch, rng: Rng) {
  const stops = lm.events.filter((e) => e.minute > 45 && ['goal', 'penalty', 'owngoal', 'sub', 'yellow', 'red', 'injury'].includes(e.type)).length;
  return clamp(Math.round(1.5 + stops * 0.3 + rng.next()), 2, 7);
}
/** A minute for display: 93 is shown as 90+3. */
export const minuteLabel = (m: number) => (m > 90 ? `90+${m - 90}` : String(m));
const SCORER_WEIGHT: Record<string, number> = { GK: 0, CB: 0.6, FB: 0.5, DM: 0.6, CM: 1.2, AM: 2.2, W: 2.6, ST: 4.2 };
const surname = (n: string) => { const i = n.indexOf(' '); return i < 0 ? n : n.slice(i + 1); };

/** Tired players play worse: full strength above 85%, about −10% at 55%. */
export const conditionFactor = (c: number) => (c >= 85 ? 1 : 0.7 + c * 0.0035);

export function createLive(seed: number, home: { xi: Player[]; bench: Player[]; formation: Formation; name: string; managerKey?: string; user?: boolean; resolve?: number; tilt?: { atk: number; def: number; talk: number }; captain?: string; takers?: SetPieceTakers; instr?: Instructions; roles?: SlotRole[]; attRoles?: SlotRole[]; defRoles?: SlotRole[]; defFormation?: Formation; attFormation?: Formation; /** One of this side's players man-marked by the opponent. */ marked?: string; routines?: Routines; pressingPlan?: PressingPlan; pressingOverride?: boolean; pressingBase?: PressingPolicy; movementPolicy?: MovementPolicy; automation?:AutomationPlan; instrOn?:Record<string,OppInstr> }, away: typeof home, venue: string, mods: MatchMods = {}): LiveMatch {
  const prepare = (s: typeof home): typeof home => {
    if (s.user || s.defFormation || s.attRoles || s.defRoles) return s;
    const choice = chooseAIFormation(identityFor(s.managerKey ?? s.name), s.formation, s.xi);
    if (choice.formation === s.formation && choice.xi === s.xi) return s;
    return { ...s, ...choice, roles: bestRoles(choice.formation, choice.xi) };
  };
  home = prepare(home); away = prepare(away);
  const rng = createRng(seed);
  const players: Record<string, Snap> = {}, perf: Record<string, Perf> = {};
  const sideOf: Record<string, SideKey> = {};
  // this match's form: consistent players stay close to their level, inconsistent ones swing
  const withForm = (p: Player) => { const s = snap(p); s.form = 1 + rng.normal(0, (21 - p.hidden.consistency) * 0.0035); return s; };
  for (const p of home.xi) { players[p.id] = withForm(p); sideOf[p.id] = 'home'; }
  for (const p of home.bench) { players[p.id] = withForm(p); sideOf[p.id] = 'home'; }
  for (const p of away.xi) { players[p.id] = withForm(p); sideOf[p.id] = 'away'; }
  for (const p of away.bench) { players[p.id] = withForm(p); sideOf[p.id] = 'away'; }
  // two players with the same name in this match: commentary and the report tell them apart ("Suárez (URU)")
  const all = [...home.xi, ...home.bench, ...away.xi, ...away.bench];
  for (const p of all) if (p.tag && all.some((q) => q !== p && q.name === p.name)) players[p.id].name = pName(p);
  for (const p of home.xi) perf[p.id] = { base: 6.3 + rng.normal(0, 0.3), goals: 0, assists: 0, saves: 0, onAt: 0 };
  for (const p of away.xi) perf[p.id] = { base: 6.3 + rng.normal(0, 0.3), goals: 0, assists: 0, saves: 0, onAt: 0 };
  const side = (s: typeof home, boost = 1, injury = 1): LiveSide => ({ formation: s.formation, xi: s.xi.map((p) => p.id), bench: s.bench.map((p) => p.id), subsUsed: 0, boost, injury, user: !!s.user, name: s.name, ...(s.user&&s.automation?{automation:createAutomation(s.automation,s.instr,s)}:{}), ...(s.user ? { transitionKnowledge: lineupTransitions(s.xi) } : {}), ...(s.managerKey ? { managerKey: s.managerKey } : {}), ...(s.resolve ? { resolve: s.resolve } : {}), ...(s.tilt ? { atk: s.tilt.atk, def: s.tilt.def, talk: s.tilt.talk } : {}), ...(s.captain ? { captain: s.captain } : {}), ...(s.takers ? { takers: s.takers } : {}), ...(s.instr ? { instr: { ...s.instr } } : {}), roles: fixRoles(s.formation, s.roles), ...normalizedPhasePlans(s), ...(s.attFormation && s.attFormation !== s.formation ? { attFormation: s.attFormation } : {}), ...(s.defFormation && s.defFormation !== s.formation ? { defFormation: s.defFormation } : {}), ...(s.marked ? { marked: s.marked } : {}), ...(s.instrOn?{instrOn:normalizeOppositionInstructions(s.instrOn,new Set([...s.xi,...s.bench].filter(p=>p.pos!=='GK').map(p=>p.id))),oppositionDynamic:true}:{}), ...(s.routines ? { routines: s.routines } : {}), ...(s.pressingPlan ? { pressingPlan: resolvePressingPlan(undefined,s.pressingPlan) } : {}), ...(s.pressingOverride!==undefined?{pressingOverride:s.pressingOverride}:{}), ...(s.pressingBase?{pressingBase:{...s.pressingBase}}:{}), ...(s.movementPolicy?{movementPolicy:normalizeMovementPolicy(s.movementPolicy)}:{}) });
  return {
    rng: rng.state(), minute: 0, done: false, neutral: !!mods.neutral, knockout: !!mods.knockout, venue, ...(mods.derby ? { derby: mods.derby } : {}), ...(mods.conditions ? { cond: mods.conditions } : {}), ...(mods.referee ? { referee: mods.referee } : {}),
    home: side(home, mods.homeBoost, mods.homeInjury), away: side(away, mods.awayBoost, mods.awayInjury),
    score: [0, 0], events: [{ minute: 0, order: 0, type: 'whistle', text: (mods.derby ? `Derby day: ${mods.derby}. Kick-off at ${venue}, and the noise is deafening.` : mods.neutral ? 'Kick-off at the national stadium.' : `Kick-off at ${venue}.`) + (mods.conditions && mods.conditions.weather !== 'clear' && mods.conditions.weather !== 'cloudy' ? ` ${WEATHER_WORD[mods.conditions.weather]}, ${mods.conditions.temp}°C, ${mods.conditions.pitch} pitch.` : '') + (mods.referee ? ` Referee: ${mods.referee.name}.` : '') }], order: 1,
    stats: { shots: [0, 0], onTarget: [0, 0], xg: [0, 0], corners: [0, 0], fouls: [0, 0], possession: 0, passAcc: [0, 0] },
    players, perf, sideOf, scoreStates:[{},{}],
    ...(home.user || away.user ? { analysis: { xg: [[0, 0]], chances: [], setPieceOutcomes: [], tacticalPeriods: [[],[]] } as MatchAnalysis } : {}),
  };
}

/** The weather's effect, worked out once per match (the conditions don't change). */
const NO_WEATHER = effectOf(undefined);
const weCache = new WeakMap<LiveMatch, ReturnType<typeof effectOf>>();
function weatherOf(lm: LiveMatch) {
  if (!lm.cond) return NO_WEATHER;
  let v = weCache.get(lm);
  if (!v) { v = effectOf(lm.cond); weCache.set(lm, v); }
  return v;
}

const ROLE_IDX = new Map<string, number[]>();
function roleIdx(f: Formation, r: string) {
  const key = `${f}|${r}`;
  let v = ROLE_IDX.get(key);
  if (!v) { v = slotsOf(f).map((x, i) => (ROLE[x] === r ? i : -1)).filter((i) => i >= 0); ROLE_IDX.set(key, v); }
  return v;
}

/** Team strength changes slowly (fatigue) or on a change of personnel: recompute every few minutes or when the XI changes. */
const strengthCache = new WeakMap<LiveSide, { at: number; xi: Array<string | null>; boost: number; roles?: SlotRole[]; formation: Formation; val: ReturnType<typeof computeStrength> }>();
const sameXi = (a: Array<string | null>, b: Array<string | null>) => a.length === b.length && a.every((x, i) => x === b[i]);
function strength(lm: LiveMatch, s: LiveSide) {
  const c = strengthCache.get(s);
  // roles and formation are replaced (never edited in place) when they change
  // computer-only matches (bigger steps) refresh it every six minutes: fatigue changes slowly
  if (c && lm.minute - c.at < ((lm.step ?? 1) > 1 ? 6 : 3) && c.boost === s.boost && c.roles === s.roles && c.formation === s.formation && sameXi(c.xi, s.xi)) return c.val;
  const val = computeStrength(lm, s);
  strengthCache.set(s, { at: lm.minute, xi: [...s.xi], boost: s.boost, roles: s.roles, formation: s.formation, val });
  return val;
}

/** Current phase-aware ratings, also used by the match simulation. */
export function liveTacticalStrength(lm:LiveMatch,key:SideKey) { return strength(lm,lm[key]); }

/** The parts of a side's strength that only change with its eleven, roles or formation: each slot's value before
    fatigue, its share of each unit, role bonuses, specials and the captain. */
interface PhaseStrength { base: number[]; cw: [number[],number[],number[]]; wsum: [number,number,number]; bonus: [number,number,number]; movement: ReturnType<typeof roleMovement>; gkBase: number }
interface StaticStrength { attackReadiness?:number;defenceReadiness?:number; attackPhase?: PhaseStrength; defencePhase?: PhaseStrength; cohesion: ReturnType<typeof unitCohesion>; movement: ReturnType<typeof roleMovement>; attackingFit?: number; out?: { ratio: number[]; depth: number }; base: number[]; cw: [number[], number[], number[]]; wsum: [number, number, number]; bonus: [number, number, number]; gkBase: number; leaderOn: boolean; L: number; defIdx: number[]; sp: ReturnType<typeof roleSpecials> }
const staticCache = new WeakMap<LiveSide, { xi: Array<string | null>; roles?: SlotRole[]; formation: Formation; def?: Formation; att?: Formation; val: StaticStrength }>();
function staticStrength(lm: LiveMatch, s: LiveSide): StaticStrength {
  const c = staticCache.get(s);
  if (c && c.roles === s.roles && c.formation === s.formation && c.def === s.defFormation && c.att === s.attFormation && sameXi(c.xi, s.xi)) return c.val;
  const slots = slotsOf(s.formation);
  const pre = (id: string | null, i: number, slot=slots[i]) => {
    if (!id) return 0;
    const p = lm.players[id];
    const big = lm.knockout || lm.derby ? 1 + ((p.bigMatches ?? 10) - 10) * 0.006 : 1;
    return p.ability * fitFor(p as unknown as Player, slot) * (p.morale === 'high' ? 1.03 : p.morale === 'low' ? 0.96 : 1) * (p.form ?? 1) * big;
  };
  // each outfield slot adds to defence, midfield and attack by its role and duty, weighted by how well he suits it
  const roles = s.roles ?? fixRoles(s.formation);
  const base: number[] = new Array(slots.length).fill(0);
  const cw: [number[], number[], number[]] = [new Array(slots.length).fill(0), new Array(slots.length).fill(0), new Array(slots.length).fill(0)];
  const wsum: [number, number, number] = [0, 0, 0], bonus: [number, number, number] = [1, 1, 1];
  for (let i = 1; i < slots.length; i++) {
    const sr = roles[i], shape = slotShape(sr), id = s.xi[i];
    const stars = id ? starsFor(lm.players[id], sr.role) : 0;
    base[i] = pre(id, i) * (id ? roleFactor(stars) * learnedRoleFactor(lm.players[id].roleKnowledge, sr) : 1);
    const pe = id && sr.pi ? instrEffect(sr.pi, lm.players[id].fa ?? {}) : null;
    const per = pe ? [pe.def, pe.mid, pe.att] : [1, 1, 1];
    for (let u = 0; u < 3; u++) { cw[u][i] = shape.w[u] * per[u]; wsum[u] += shape.w[u]; }
    const b = ROLE_BY_ID[sr.role]?.bonus;
    if (b && id) { const q = Math.min(1, stars / 3.5); bonus[0] *= 1 + (b.def ?? 0) * q; bonus[1] *= 1 + (b.mid ?? 0) * q; bonus[2] *= 1 + (b.att ?? 0) * q; }
  }
  const gkStars = s.xi[0] ? starsFor(lm.players[s.xi[0]], roles[0].role) : 2.5;
  // without the ball: where each player goes in the defensive shape, how well he fits there, and how deep it sits
  let out: StaticStrength['out'];
  if (s.defFormation && s.defFormation !== s.formation) {
    const map = shapeMap(s.formation, s.defFormation), outSlots = slotsOf(s.defFormation);
    // how much better or worse each player fits his position without the ball than with it
    const ratio: number[] = new Array(slots.length).fill(1);
    for (let i = 1; i < slots.length; i++) {
      const id = s.xi[i], j = map[i];
      if (!id || j < 0) continue;
      const p = lm.players[id] as unknown as Player;
      ratio[i] = fitFor(p, outSlots[j]) / Math.max(0.3, fitFor(p, slots[i]));
    }
    const depth = (f: Formation) => layoutOf(f).slice(1).reduce((a, q) => a + q[1], 0) / 10;
    out = { ratio, depth: depth(s.defFormation) - depth(s.formation) };
  }
  let attackingFit: number | undefined;
  if (s.attFormation && s.attFormation !== s.formation) {
    const map = shapeMap(s.formation, s.attFormation), target = slotsOf(s.attFormation);
    let sum = 0, weight = 0;
    for (let i = 1; i < slots.length; i++) {
      const id = s.xi[i], j = map[i];
      if (!id || j < 0) continue;
      const p = lm.players[id] as unknown as Player;
      const w = cw[2][i] + cw[1][i] * 0.5;
      sum += w * fitFor(p, target[j]) / Math.max(0.3, fitFor(p, slots[i]));
      weight += w;
    }
    attackingFit = weight ? Math.max(0.9, Math.min(1.04, 1 + (sum / weight - 1) * 0.25)) : 1;
  }

  // Opt-in phase plans use the actual target positions and roles, while a legacy tactic follows
  // the previous shape-fit path exactly. A player remains in his original XI index throughout.
  const plannedMovement=s.movementPolicy?positionalMovement(s,s.xi,s.movementPolicy,Object.fromEntries(s.xi.filter((id): id is string=>!!id).map(id=>[id,lm.players[id].partnerships]))):undefined;
  const phaseProfile=(phase:RolePhase):PhaseStrength|undefined=>{
    if(!s[phaseRoleField(phase)]) return;
    const target=phaseFormation(s,phase), targetSlots=slotsOf(target), map=shapeMap(s.formation,target);
    const rs=phaseRolesInXiOrder(s,phase);
    const base=new Array<number>(slots.length).fill(0);
    const cw:PhaseStrength['cw']=[new Array(slots.length).fill(0),new Array(slots.length).fill(0),new Array(slots.length).fill(0)];
    const wsum:PhaseStrength['wsum']=[0,0,0],bonus:PhaseStrength['bonus']=[1,1,1];
    for(let i=1;i<slots.length;i++){
      const r=rs[i], shape=slotShape(r), id=s.xi[i], p=id?lm.players[id]:undefined;
      const stars=p?starsFor(p,r.role):0;
      base[i]=pre(id,i,targetSlots[map[i]])*(p?roleFactor(stars)*learnedRoleFactor(p.roleKnowledge,r):1);
      const pe=p&&r.pi?instrEffect(r.pi,p.fa??{}):null;
      const per=pe?[pe.def,pe.mid,pe.att]:[1,1,1];
      const b=ROLE_BY_ID[r.role]?.bonus,q=Math.min(1,stars/3.5);
      for(let u=0;u<3;u++){
        cw[u][i]=shape.w[u]*per[u];wsum[u]+=shape.w[u];
        if(b&&p)bonus[u]*=1+([b.def??0,b.mid??0,b.att??0][u])*q;
      }
    }
    const keeper=s.xi[0]?lm.players[s.xi[0]]:undefined;
    return {base,cw,wsum,bonus,movement:(phase==='attack'?plannedMovement:undefined)??roleMovement(rs.map((r,i)=>s.xi[i]?r:undefined)),gkBase:pre(s.xi[0],0)*roleFactor(keeper?starsFor(keeper,rs[0].role):2.5)*learnedRoleFactor(keeper?.roleKnowledge,rs[0])};
  };
  const attackPhase=phaseProfile('attack'),defencePhase=phaseProfile('defence');
  const cap = captainOnPitch(lm, s);
  const val: StaticStrength = {
    attackPhase, defencePhase,
    ...(s.user?{attackReadiness:phaseReadinessFactor(phaseReadiness(s.xi.flatMap(id=>id&&lm.players[id]?[lm.players[id].phaseKnowledge]:[]),'attack',phaseFormation(s,'attack'))),defenceReadiness:phaseReadinessFactor(phaseReadiness(s.xi.flatMap(id=>id&&lm.players[id]?[lm.players[id].phaseKnowledge]:[]),'defence',phaseFormation(s,'defence')))}:{}),
    cohesion: unitCohesion(s.formation, s.xi, Object.fromEntries(s.xi.filter((id): id is string => !!id).map(id => [id, lm.players[id].partnerships]))),
    movement: plannedMovement??roleMovement(roles.map((role, i) => s.xi[i] ? role : undefined)), attackingFit, out, base, cw, wsum, bonus, gkBase: pre(s.xi[0], 0) * roleFactor(gkStars) * learnedRoleFactor(s.xi[0] ? lm.players[s.xi[0]].roleKnowledge : undefined, roles[0]),
    leaderOn: s.xi.some((id) => id && lm.players[id].leader), L: cap ? cap.attrs.Leadership : 10,
    defIdx: [0, ...roleIdx(s.formation, 'def')], sp: roleSpecials(s),
  };
  staticCache.set(s, { xi: [...s.xi], roles: s.roles, formation: s.formation, def: s.defFormation, att: s.attFormation, val });
  return val;
}

function computeStrength(lm: LiveMatch, s: LiveSide) {
  const st = staticStrength(lm, s);
  // fatigue is what moves during a match
  const cond = s.xi.map((id) => (id ? conditionFactor(lm.players[id].condition) : 0));
  const unit = (u: 0 | 1 | 2, profile: Pick<PhaseStrength,'wsum'|'cw'|'base'|'bonus'>=st) => {
    if (profile.wsum[u] <= 0) return 60;
    let tot = 0;
    const w = profile.cw[u];
    for (let i = 1; i < w.length; i++) if (w[i]) tot += w[i] * profile.base[i] * cond[i];
    return (tot / profile.wsum[u]) * profile.bonus[u];
  };
  // a leader on the pitch lifts everyone a little; so does a good captain, more so when chasing the game
  const si = s === lm.home ? 0 : 1;
  const behind = lm.minute >= 45 && lm.score[si] < lm.score[1 - si];
  const L = st.L;
  const k = s.boost * (st.leaderOn ? 1.015 : 1) * (1 + (L - 10) * 0.0015) * (behind ? 1 + (L - 10) * 0.002 : 1);
  let defence = unit(0), mid = unit(1), attack = unit(2) * (st.attackingFit ?? 1) * st.movement.attack;
  attack *= 1 + st.cohesion.attack * 0.01;
  mid *= st.movement.midfield * (1 + st.cohesion.midfield * 0.01);
  defence *= st.movement.transitionDefence * (1 + st.cohesion.defence * 0.01);
  if (st.out) {
    // a separate shape without the ball: blend in how well the players suit their defensive slots; a deeper
    // shape is more solid but threatens less on the break
    const o = st.out;
    // each player's fit change, weighted by what he gives the unit
    const fitChange = (u: 0 | 1) => { let w = 0, r = 0; for (let i = 1; i < o.ratio.length; i++) { const c = st.cw[u][i]; if (c && s.xi[i]) { w += c; r += c * o.ratio[i]; } } return w ? r / w : 1; };
    defence *= 0.6 + 0.4 * fitChange(0);
    mid *= 0.8 + 0.2 * fitChange(1);
    defence *= 1 + o.depth * 0.004;
    attack *= 1 - Math.max(0, o.depth) * 0.002;
  }
  // Match opportunities already combine attack, midfield and defence ratings; explicitly configured
  // phase units replace the relevant legacy unit, with midfield shared between both phases.
  const ap=st.attackPhase,dp=st.defencePhase;
  if(ap) attack=unit(2,ap)*ap.movement.attack*(1+st.cohesion.attack*0.01)*(1-Math.max(0,st.out?.depth??0)*0.002);
  if(ap&&!dp) defence*=ap.movement.transitionDefence/st.movement.transitionDefence;
  if(dp) defence=unit(0,dp)*(ap?.movement.transitionDefence??st.movement.transitionDefence)*(1+st.cohesion.defence*0.01)*(1+(st.out?.depth??0)*0.004);
  if(ap||dp){
    const phaseMid=(p:PhaseStrength)=>unit(1,p)*p.movement.midfield*(1+st.cohesion.midfield*0.01);
    mid=((ap?phaseMid(ap):mid)+(dp?phaseMid(dp):mid))/2;
  }
  return { gk: (dp?.gkBase??st.gkBase) * cond[0] * k, defence: defence * k*(st.defenceReadiness??1), mid: mid * k, attack: attack * k*(st.attackReadiness??1), defIdx: st.defIdx, sp: st.sp };
}

const onPitch = (s: LiveSide) => s.xi.filter((x): x is string => !!x);

/** Instruction effects for both sides, recomputed only when either side's instructions change. */
const effCache = new WeakMap<LiveMatch, { h?: Instructions; a?: Instructions; eH: ReturnType<typeof instructionEffects>; eA: ReturnType<typeof instructionEffects> }>();
function effectsFor(lm: LiveMatch) {
  const c = effCache.get(lm);
  if (c && c.h === lm.home.instr && c.a === lm.away.instr) return c;
  const eH = instructionEffects(lm.home.instr, lm.away.instr), eA = instructionEffects(lm.away.instr, lm.home.instr);
  const v = { h: lm.home.instr, a: lm.away.instr, eH, eA };
  effCache.set(lm, v);
  return v;
}

/** Records a shot for the analysis (your matches only). Open-play chances count as counter-attacks in
    proportion to how much the side counters and how exposed the opponent is; worked out from the minute, not the
    random stream, so recording never changes a result. */
function recordSetPiece(lm:LiveMatch,side:0|1,kind:SetPieceOutcome['kind'],xg:number,goal:boolean,takerId?:string,receiverId?:string,restartSide?:CornerSide) {
  if(!lm.analysis?.setPieceOutcomes)return;
  const a=side===0?lm.home:lm.away,d=side===0?lm.away:lm.home;
  const k=kind==='corner'?'corner':kind==='free kick'?'fk':kind==='throw-in'?'throwIn':undefined;
  const dk=k==='corner'?'cornerDefence':k==='fk'?'fkDefence':'throwDefence';
  const ar=k?restartRoutineForSide(a.routines,k,restartSide):a.routines;
  const dr=k?restartRoutineForSide(d.routines,dk,restartSide):d.routines;
  lm.analysis.setPieceOutcomes.push({side,minute:lm.minute,kind,attackKey:k?routineKey(ar??DEFAULT_ROUTINES,k):'penalty',defenceKey:k?routineKey(dr??DEFAULT_ROUTINES,dk):'penalty',xg,goal,takerId,receiverId,...(restartSide?{restartSide}:{})});
}
function noteRoutine(lm:LiveMatch,si:0|1,kind:RoutineKind,r:Routines|undefined) {
  if(!lm.analysis)return;
  const usage=lm.analysis.routineUsage??=[{},{}];
  const key=routineKey(r??DEFAULT_ROUTINES,kind);
  usage[si][key]=(usage[si][key]??0)+1;
}
function noteChance(lm: LiveMatch, si: 0 | 1, src: ChanceSource, goal: boolean, player?: string) {
  if (!lm.analysis) return;
  let s = src;
  if (src === 'open') {
    const me = si === 0 ? lm.home : lm.away, them = si === 0 ? lm.away : lm.home;
    const share = 0.12 + (me.instr?.onWin === 'counter' ? 0.18 : 0) + (them.instr?.line === 'high' ? 0.12 : 0) + (them.instr?.mentality === 'attacking' || them.instr?.mentality === 'positive' ? 0.05 : 0);
    if (((lm.minute * 31 + si * 17 + lm.stats.shots[si] * 7) % 100) / 100 < share) s = 'counter';
  }
  lm.analysis.chances.push({ m: lm.minute, side: si, src: s, goal, ...(player ? { player } : {}) });
}

/** The role a player has in his current slot. */
const roleAt = (s: LiveSide, id: string) => phaseRoleAt(s,'attack',s.xi.indexOf(id))?.role;
/** How often a player gets into scoring positions: from his slot's role and duty. */
function scorerWeight(s: LiveSide, p: Snap) {
  const i = s.xi.indexOf(p.id);
  const sr = phaseRoleAt(s,'attack',i);
  const w = sr ? slotShape(sr).scorer : SCORER_WEIGHT[POS_GROUP[p.pos]] ?? 1;
  const oi = s.instrOn?.[p.id];
  return w*oppositionScorerFactor(s.marked===p.id?'tight':oi,p.fa??p.attrs);
}
/** Open-play conversion from an average chance, independent of the team chance-creation rate.
 * Attribute multipliers are deliberately modest because team strength already reflects ability.
 */
export function openPlayConversion(base: number, finishing: number, composure: number, reflexes: number, oneOnOnes: number) {
  const attack = 1 + (finishing - 10) * 0.018 + (composure - 10) * 0.009;
  const keeper = 1 - (reflexes - 10) * 0.012 - (oneOnOnes - 10) * 0.008;
  return clamp(base * attack * keeper, 0.025, 0.65);
}

/** Specials from roles: a sweeper keeper covers a high line, a pressing forward unsettles their midfield,
    a target forward feeds on wide play. */
export function roleSpecials(s: LiveSide) {
  const attack=s.attRoles?phaseRolesInXiOrder(s,'attack'):(s.roles??[]);
  const defence=s.defRoles?phaseRolesInXiOrder(s,'defence'):(s.roles??[]);
  const has = (rs:SlotRole[],sp: string) => rs.some((r, i) => s.xi[i] && ROLE_BY_ID[r.role]?.special === sp);
  const on = defence.filter((_, i) => s.xi[i]);
  // pressing forwards count fully; players told to press more count half, those told to press less take half off
  const presser = on.filter((r) => ROLE_BY_ID[r.role]?.special === 'presser').length + on.filter((r) => r.pi?.press === 'more').length * 0.5 - on.filter((r) => r.pi?.press === 'less').length * 0.5;
  return { sweeper: has(defence,'sweeper'), target: has(attack,'target'), presser: Math.max(-2, presser), tacklers: on.filter((r) => r.pi?.tackle === 'harder').length };
}

/** The captain if he's on the pitch, else whoever leads best among those playing. */
export function captainOnPitch(lm: LiveMatch, s: LiveSide): Snap | undefined {
  const ids = onPitch(s);
  if (s.captain && ids.includes(s.captain)) return lm.players[s.captain];
  return ids.map((id) => lm.players[id]).sort((a, b) => b.attrs.Leadership - a.attrs.Leadership)[0];
}

/** Selects a sensible AI change at a substitution window. It weighs fatigue, match performance,
    positional fit and the fresh player's quality instead of replacing only the most exhausted player. */
export function aiSubstitutionPlan(lm: LiveMatch, key: SideKey): { offId: string; onId: string } | undefined {
  const s = lm[key];
  if (s.user || s.subsUsed >= MAX_SUBS) return undefined;
  const si = key === 'home' ? 0 : 1;
  const goalDiff = lm.score[si] - lm.score[1 - si];
  const minute = lm.minute;
  const baseThreshold = minute < 65 ? 76 : minute < 78 ? 70 : 64;
  const threshold = clamp(baseThreshold + (goalDiff < 0 ? 4 : goalDiff > 0 ? -3 : 0), 58, 82);
  const candidates = onPitch(s)
    .map((id) => lm.players[id])
    .filter((p) => POS_GROUP[p.pos] !== 'GK')
    .map((p) => {
      const performance = lm.perf[p.id];
      const rating = performance ? performance.base + performance.goals * 1.1 + performance.assists * 0.6 - (performance.card === 'red' ? 1.2 : performance.card === 'yellow' ? 0.2 : 0) : 6.3;
      return { p, rating, urgency: (100 - p.condition) + Math.max(0, 6.1 - rating) * 5 };
    })
    .filter(({ p, rating }) => p.condition <= threshold || rating < 5.7)
    .sort((a, b) => b.urgency - a.urgency);
  for (const { p, rating } of candidates) {
    const slot = slotsOf(s.formation)[s.xi.indexOf(p.id)];
    const replacement = bestReplacement(lm, s, slot);
    if (!replacement) continue;
    const currentValue = p.ability * fitFor(p as unknown as Player, slot) * conditionFactor(p.condition);
    const replacementValue = replacement.ability * fitFor(replacement as unknown as Player, slot) * conditionFactor(replacement.condition);
    // A fresh substitute should not weaken the side materially; poor form can justify a small trade-off.
    const minimumGain = rating < 5.7 ? 0.94 : 1.015;
    if (replacementValue >= currentValue * minimumGain) return { offId: p.id, onId: replacement.id };
  }
  return undefined;
}

/** Who takes a set piece: the chosen taker if he's on the pitch, else the best at it. */
export function setPieceTaker(lm: LiveMatch, s: LiveSide, kind: keyof SetPieceTakers, side?: 'left' | 'right', preferred?:string): Snap | undefined {
  const ids = onPitch(s).filter((id) => POS_GROUP[lm.players[id].pos] !== 'GK');
  const want = preferred&&ids.includes(preferred)?preferred:orderedTakers(s.routines,kind,ids,s.takers?.[kind],side)[0];
  if (want) return lm.players[want];
  const score = (p: Snap) => (kind === 'pen' ? p.attrs.Penalties + p.attrs.Composure / 2 : kind === 'fk' ? p.attrs['Free Kicks'] : p.attrs.Corners);
  return ids.map((id) => lm.players[id]).sort((a, b) => score(b) - score(a))[0];
}

/** Chance a set piece is scored, from the taker's attributes. */
export const penaltyChance = (p: Snap) => clamp(0.52 + p.attrs.Penalties * 0.012 + p.attrs.Composure * 0.006, 0.55, 0.92);
/** Small goalkeeper adjustment to in-match penalties, preserving neutral conversion. */
export function penaltyConversion(base: number, reflexes: number, oneOnOnes: number) {
  return clamp(base - (reflexes - 10) * 0.004 - (oneOnOnes - 10) * 0.006, 0.5, 0.95);
}

/** Delivery quality is established before the recipient's execution and keeper response. */
export function setPieceConversion(base: number, execution: number, composure: number, reflexes: number) {
  return clamp(base * (1 + (execution - 10) * 0.025 + (composure - 10) * 0.008) * (1 - (reflexes - 10) * 0.012), 0, 0.95);
}

export const freeKickChance = (p: Snap) => clamp(0.02 + p.attrs['Free Kicks'] * 0.0045, 0.02, 0.12);
export const cornerChance = (p: Snap) => clamp(0.008 + p.attrs.Corners * 0.0011, 0.008, 0.032);

function push(lm: LiveMatch, e: Omit<MatchEvent, 'order'>) { lm.events.push({ ...e, order: lm.order++ }); }

function bestReplacement(lm: LiveMatch, s: LiveSide, slot: string) {
  return s.bench.filter((id) => !lm.perf[id]).map((id) => lm.players[id]).sort((a, b) => b.ability * fitFor(b as unknown as Player, slot) * conditionFactor(b.condition) - a.ability * fitFor(a as unknown as Player, slot) * conditionFactor(a.condition))[0];
}

/** Swaps a player on the pitch for one on the bench. Returns an error message or null. */
export function substitute(lm: LiveMatch, key: SideKey, offId: string, onId: string, forced = false): string | null {
  const s = lm[key];
  if (lm.done) return 'The match is over.';
  if (s.subsUsed >= MAX_SUBS) return `All ${MAX_SUBS} substitutions are used.`;
  const i = s.xi.indexOf(offId);
  if (i < 0) return 'That player is not on the pitch.';
  if (!s.bench.includes(onId) || lm.perf[onId]) return 'That player is not available to come on.';
  s.xi[i] = onId;
  s.subsUsed++;
  lm.perf[offId].offAt = lm.minute;
  lm.perf[onId] = { base: 6.3, goals: 0, assists: 0, saves: 0, onAt: lm.minute };
  const off = lm.players[offId], on = lm.players[onId];
  push(lm, { minute: Math.max(1, lm.minute), type: 'sub', side: key, playerId: onId, player: surname(on.name), text: `${forced ? 'Forced change' : 'Substitution'} for ${s.name}: ${on.name} replaces ${off.name}.` });
  return null;
}

/** Conditional card probabilities for a committed foul, calibrated to the previous baseline rates. */
export function foulDiscipline(strictness: number, intensity: number, derby: boolean) {
  const ref = clamp(strictness, 0.7, 1.3);
  const severity = clamp(intensity, 0.5, 2);
  return {
    yellow: clamp((derby ? 2.4 / 15 : 1.7 / 11) * ref * (1 + (severity - 1) * 0.12), 0.04, 0.35),
    red: clamp(0.025 / (derby ? 15 : 11) * ref * severity, 0, 0.015),
    secondYellow: clamp(0.3 * ref, 0.15, 0.5),
  };
}

/** Simulates one minute. */
function applyAutomationPhases(s:LiveSide,rule?:import('./tactical-automation').AutomationRule):boolean{
  const state=s.automation;if(!state?.phaseBase)return false;
  const next=resolvedAutomationPhases(s,state.phaseBase,rule);
  if(JSON.stringify(snapshotAutomationPhases(s))===JSON.stringify(next))return false;
  const target=next.baseFormation??s.formation;
  if(target!==s.formation){s.xi=remapAutomationXi(s.xi,state.phaseBase.baseFormation??s.formation,s.formation,target);s.formation=target;}
  s.roles=next.baseRoles??s.roles;
  s.attFormation=next.attFormation;s.defFormation=next.defFormation;s.attRoles=next.attRoles;s.defRoles=next.defRoles;
  strengthCache.delete(s);staticCache.delete(s);
  return true;
}
function pauseForManualChange(s:LiveSide){
  const state=s.automation;if(!state)return;
  if(state.phaseBase)state.phaseBase=snapshotAutomationPhases(s);
  manualAutomation(state,withDefaults(s.instr));
}
function updateAutomation(lm:LiveMatch,key:SideKey):boolean{
  const s=lm[key],state=s.automation;if(!s.user||!state?.enabled)return false;
  const other=lm[key==='home'?'away':'home'],ids=onPitch(s).filter(id=>lm.players[id]?.pos!=='GK');
  const si=key==='home'?0:1;
  const next=evaluateAutomation(state,{minute:lm.minute,goalDiff:lm.score[si]-lm.score[1-si],
    condition:ids.length?ids.reduce((sum,id)=>sum+lm.players[id].condition,0)/ids.length:100,
    opponentPress:other.instr?.press,opponentLine:other.instr?.line,players:onPitch(s).length,opponentPlayers:onPitch(other).length});
  if(!next)return false;
  s.instr=next;
  return applyAutomationPhases(s,state.active===null?undefined:state.plan.rules[state.active]);
}
export function setLiveAutomation(lm:LiveMatch,key:SideKey,enabled:boolean){
  const s=lm[key],state=s.automation;if(lm.done||!s.user||!state||state.enabled===enabled)return;
  if(!enabled){s.instr=pauseAutomation(state);applyAutomationPhases(s);return;}
  state.base=withDefaults(s.instr);if(state.phaseBase)state.phaseBase=snapshotAutomationPhases(s);state.enabled=true;state.active=null;updateAutomation(lm,key);
}
export function setLiveInstructions(lm:LiveMatch,key:SideKey,change:Partial<Instructions>){
  if(lm.done)return;
  const s=lm[key];s.instr={...withDefaults(s.instr),...change};
  if(s.automation)pauseForManualChange(s);
}

export function tick(lm: LiveMatch) {
  if (lm.done) return;
  const rng = createRng(lm.rng);
  // computer-only matches step two minutes at a time (each chance scaled to match); yours go minute by minute
  const k = lm.step ?? 1, per = k / MATCH_MINUTES;
  const previousMinute=lm.minute;
  const m = (lm.minute = Math.min(lm.added === undefined ? 90 : 90 + lm.added, lm.minute + k));
  const before: [number, number] = [lm.score[0], lm.score[1]];
  const beforeAutomationXg: [number,number]|undefined=lm.scoreStates||(lm.analysis&&(lm.analysis.tacticalPeriods||lm.home.automation?.enabled||lm.away.automation?.enabled))?[...lm.stats.xg]:undefined;
  const crossed = (t: number) => m - k < t && m >= t;
  upgradeOppositionCost(lm.home,lm.away);upgradeOppositionCost(lm.away,lm.home);
  let H = strength(lm, lm.home), A = strength(lm, lm.away);
  // computer-run sides set up at kick-off and react to the score on the hour and at 75
  if (crossed(1) || crossed(45) || crossed(60) || crossed(75) || crossed(80) || crossed(85)) for (const key of ['home', 'away'] as const) {
    const s = lm[key];
    if (s.user) continue;
    const mine = key === 'home' ? H : A, theirs = key === 'home' ? A : H;
    const ratio = (mine.attack + mine.mid + mine.defence) / Math.max(1, theirs.attack + theirs.mid + theirs.defence);
    const diff = key === 'home' ? lm.score[0] - lm.score[1] : lm.score[1] - lm.score[0];
    const other = lm[key === 'home' ? 'away' : 'home'];
    const ids = onPitch(s), opponentIds = onPitch(other);
    const basePlan = aiInstructions(m, diff, ratio, other.instr);
    const capacity = pressingCapacity(s.xi.slice(1).flatMap(id => id && lm.players[id] ? [lm.players[id]] : []));
    const plan = identityPlan(basePlan, identityFor(s.managerKey ?? s.name), m, diff, ratio, capacity, other.instr, s.managerKey);
    const si = key === 'home' ? 0 : 1;
    const next = adaptToMatch(plan, {
      minute: m, goalDiff: diff,
      xgFor: lm.stats.xg[si], xgAgainst: lm.stats.xg[1 - si],
      shotsFor: lm.stats.shots[si], shotsAgainst: lm.stats.shots[1 - si],
      condition: ids.length ? ids.reduce((sum, id) => sum + lm.players[id].condition, 0) / ids.length : 0,
      players: ids.length, opponentPlayers: opponentIds.length,
    });
    if (m > k && s.instr && next.mentality !== s.instr.mentality) {
      push(lm, { minute: m, type: 'chance', side: key, text: next.mentality === 'attacking' || next.mentality === 'very attacking' ? `${s.name} throw caution to the wind: more men forward, pressing high.` : next.mentality === 'defensive' || next.mentality === 'very defensive' ? `${s.name} shut up shop, dropping deep to protect the lead.` : `${s.name} settle into a steadier shape.` });
    }
    s.instr = next;
  }
  if(updateAutomation(lm,'home'))H=strength(lm,lm.home);
  if(updateAutomation(lm,'away'))A=strength(lm,lm.away);
  const { eH, eA } = effectsFor(lm);
  const capacity = (s: LiveSide) => pressingCapacity(s.xi.slice(1).flatMap(id => id && lm.players[id] ? [lm.players[id]] : []));
  const capH = capacity(lm.home), capA = capacity(lm.away);
  const pressTargets = (s:LiveSide) => {
    const shape=phaseFormation(s,'attack'),slots=slotsOf(shape),map=shape===s.formation?undefined:shapeMap(s.formation,shape);
    const def=Object.values(s.instrOn??{}).includes('exploit')?phaseFormation(s,'defence'):shape,defSlots=def===shape?slots:slotsOf(def),defMap=def===shape?map:def===s.formation?undefined:shapeMap(s.formation,def);
    return s.xi.flatMap((id,i)=>id&&lm.players[id]?[{id,slot:slots[map?.[i]??i],defSlot:defSlots[defMap?.[i]??i],attrs:lm.players[id].fa??lm.players[id].attrs,condition:lm.players[id].condition}]:[]);
  };
  const targetsH=pressTargets(lm.home),targetsA=pressTargets(lm.away);
  const trapH = pressingPlanEffects(lm.home.pressingPlan,lm.home.instr,lm.away.instr,capH,targetsA);
  const trapA = pressingPlanEffects(lm.away.pressingPlan,lm.away.instr,lm.home.instr,capA,targetsH);
  const oiH=oppositionInstructionEffects(lm.away.instrOn,targetsA,capH),oiA=oppositionInstructionEffects(lm.home.instrOn,targetsH,capA);
  const routeEffect=(s:LiveSide,other:LiveSide,pressure:number)=>{
    if(!hasAdvancedRoutes(s.instr))return advancedRouteEffects(s.instr,other.instr,[],[],pressure);
    const xi=s.xi.map(id=>id&&lm.players[id]?{attrs:lm.players[id].fa??lm.players[id].attrs,condition:lm.players[id].condition}:undefined);
    return advancedRouteEffects(s.instr,other.instr,routeOutlets(s,'attack',xi),routeOutlets(s,'defence',xi),pressure);
  };
  const routeH=routeEffect(lm.home,lm.away,capA),routeA=routeEffect(lm.away,lm.home,capH);
  const spH = H.sp, spA = A.sp;
  // role specials: a sweeper keeper covers a high line; a target forward feeds on wide play
  const transH = transitionModifiers(lm.home.instr, lm.home.transitionKnowledge), transA = transitionModifiers(lm.away.instr, lm.away.transitionKnowledge);
  const defH = oiH.ownDefence * routeH.def * trapH.def * eH.def * transH.recovery * transitionExposure(lm.home.instr, lm.away.instr, capH) * (spH.sweeper && lm.home.instr?.line === 'high' ? 1.03 : 1), defA = oiA.ownDefence * routeA.def * trapA.def * eA.def * transA.recovery * transitionExposure(lm.away.instr, lm.home.instr, capA) * (spA.sweeper && lm.away.instr?.line === 'high' ? 1.03 : 1);
  const atkH = oiH.ownAttack * routeH.atk * eH.atk * transH.attack * (spH.target && (lm.home.instr?.width === 'wide' || lm.home.instr?.approach === 'flanks') ? 1.015 : 1);
  const atkA = oiA.ownAttack * routeA.atk * eA.atk * transA.attack * (spA.target && (lm.away.instr?.width === 'wide' || lm.away.instr?.approach === 'flanks') ? 1.015 : 1);
  const midH = oiA.oppMid * routeH.mid * routeA.oppMid * trapA.mid * H.mid * eH.mid * eA.oppMid * transA.press * pressingAdjustment(lm.away.instr, capA) * Math.pow(0.99, spA.presser), midA = oiH.oppMid * routeA.mid * routeH.oppMid * trapH.mid * A.mid * eA.mid * eH.oppMid * transH.press * pressingAdjustment(lm.home.instr, capH) * Math.pow(0.99, spH.presser);
  const reds = (s: LiveSide) => s.xi.filter((x) => !x).length;
  const redH = Math.pow(0.82, reds(lm.home)), redA = Math.pow(0.82, reds(lm.away));
  const tH = lm.home, tA = lm.away;
  const attH = (((H.attack * 0.6 + midH * 0.4) * (tH.atk ?? 1) * atkH) / ((A.defence * 0.7 + A.gk * 0.3) * (tA.def ?? 1) * defA || 1)) * redH / redA;
  const attA = (((A.attack * 0.6 + midA * 0.4) * (tA.atk ?? 1) * atkA) / ((H.defence * 0.7 + H.gk * 0.3) * (tH.def ?? 1) * defH || 1)) * redA / redH;
  const chaos = eH.chaos * eA.chaos;
  // open play (set pieces are added separately below)
  const we = weatherOf(lm);
  const xg90 = [clamp(1.085 * Math.pow(attH, 2.6) * (lm.neutral ? 1 : 1.12) * chaos * we.xg * styleFactor(we, lm.home.instr), 0.12, 4), clamp(1.085 * Math.pow(attA, 2.6) * chaos * we.xg * styleFactor(we, lm.away.instr), 0.12, 4)] as const;
  const shotVolumes = [tacticalShotVolume(lm.home.instr, lm.away.instr), tacticalShotVolume(lm.away.instr, lm.home.instr)];
  const press = [clamp(attH, 0.6, 1.6), clamp(attA, 0.6, 1.6)] as const;
  lm.stats.possession += clamp(50 + (midH - midA) * 0.45 + rng.normal(2, 6), 25, 75) * k;
  lm.stats.passAcc[0] += clamp(72 + (H.mid - 100) * 0.25 + passingPressure(lm.home.instr, lm.away.instr, capA) + trapA.pass + oiA.oppPass + routeH.pass + rng.normal(0, 3), 55, 95) * k;
  lm.stats.passAcc[1] += clamp(72 + (A.mid - 100) * 0.25 + passingPressure(lm.away.instr, lm.home.instr, capH) + trapH.pass + oiH.oppPass + routeA.pass + rng.normal(0, 3), 55, 95) * k;

  (['home', 'away'] as const).forEach((key, si) => {
    const s = lm[key], other = lm[key === 'home' ? 'away' : 'home'];
    const ef = si === 0 ? eH : eA;
    const ids = onPitch(s);
    if (!ids.length) return;
    const xg = xg90[si] * per * (s.resolve && m >= 75 && lm.score[si] < lm.score[1 - si] ? s.resolve : 1);
    const pl = ids.map((id) => lm.players[id]);
    // Keep the previous baseline probability of an open-play shot (goal or miss).
    const shot = openPlayShotProfile(xg, xg + (1 - xg) * xg90[si] * 6.5 * per, shotVolumes[si]);
    if (rng.chance(shot.probability)) {
      const sc = rng.weighted(pl, (p) => scorerWeight(s, p) + 0.02);
      const gk = other.xi[0] ? lm.players[other.xi[0]!] : undefined;
      const base = shot.quality;
      const conversion = openPlayConversion(base, sc.attrs.Finishing, sc.attrs.Composure, gk?.attrs.Reflexes ?? 10, gk?.attrs['One on Ones'] ?? 10);
      // xG is the pre-finishing quality of actual shots, not a per-minute goal forecast.
      lm.stats.xg[si] += base;
      lm.stats.shots[si]++;
      if (rng.chance(conversion)) {
        const teammates = pl.filter((p) => p !== sc);
        const as = teammates.length ? rng.weighted(teammates, (p) => ((POS_GROUP[p.pos] === 'GK' ? 0.1 : 1) * p.attrs.Passing) / 10) : undefined;
        lm.perf[sc.id].goals++; if (as) lm.perf[as.id].assists++;
        lm.score[si]++; lm.stats.onTarget[si]++;
      const lines = [`${sc.name} finishes clinically${as ? ` after ${surname(as.name)}'s pass` : ''}.`, `${sc.name} curls it into the top corner!${as ? ` ${surname(as.name)} with the assist.` : ''}`,
          `${sc.name} gets on the end of ${as ? surname(as.name) + "'s" : 'a'} cross and heads it in.`, `${sc.name} slots it under the keeper${as ? `; ${surname(as.name)} split the defence` : ''}.`];
      push(lm, { minute: m, type: 'goal', side: key, playerId: sc.id, player: surname(sc.name), score: [...lm.score] as [number, number], text: rng.pick(lines) });
        noteChance(lm, si as 0 | 1, 'open', true, surname(sc.name));
      } else {
        noteChance(lm, si as 0 | 1, 'open', false, surname(sc.name));
        if (rng.chance(0.38)) {
          lm.stats.onTarget[si]++;
          if (gk) lm.perf[gk.id].saves++;
          if (gk && rng.chance(0.3)) push(lm, { minute: m, type: 'save', side: key === 'home' ? 'away' : 'home', text: `${gk.name} denies ${surname(sc.name)} with a fine save.` });
        } else if (rng.chance(0.18)) push(lm, { minute: m, type: 'chance', side: key, text: rng.pick([`${sc.name} drags a shot just wide.`, `${sc.name} heads over from a corner.`, `Chance for ${surname(sc.name)}, but it's blocked.`]) });
      }
    }
    // Set pieces: delivery quality, recipient execution and the opposing keeper.
    const keeper = other.xi[0] ? lm.players[other.xi[0]!] : undefined;
    const reflexes = keeper?.attrs.Reflexes ?? 10;
    const recipients = pl.filter((x) => POS_GROUP[x.pos] !== 'GK');
    const scoreSetPiece = (sc: Snap, as: Snap | undefined, type: 'goal' | 'penalty', text: string) => {
      lm.perf[sc.id].goals++; if (as) lm.perf[as.id].assists++;
      lm.score[si]++; lm.stats.shots[si]++; lm.stats.onTarget[si]++;
      push(lm, { minute: m, type, side: key, playerId: sc.id, player: surname(sc.name), score: [...lm.score] as [number, number], text });
    };
    if (rng.chance(0.15 * press[si] * per * (lm.referee?.strictness ?? 1))) {
      const tk = setPieceTaker(lm, s, 'pen');
      if (tk) {
        const p = penaltyConversion(penaltyChance(tk), reflexes, keeper?.attrs['One on Ones'] ?? 10);
        lm.stats.xg[si] += 0.76;
        const scored = rng.chance(p);
        recordSetPiece(lm,si as 0|1,'penalty',0.76,scored,tk.id,tk.id);
        noteChance(lm, si as 0 | 1, 'penalty', scored, surname(tk.name));
        if (scored) scoreSetPiece(tk, undefined, 'penalty', rng.pick([`Penalty! ${tk.name} sends the keeper the wrong way.`, `Penalty! ${tk.name} smashes it into the roof of the net.`]));
        else {
          lm.stats.shots[si]++;
          const gk = other.xi[0] ? lm.players[other.xi[0]!] : undefined;
          if (gk && rng.chance(0.6)) { lm.stats.onTarget[si]++; lm.perf[gk.id].saves++; push(lm, { minute: m, type: 'save', side: key === 'home' ? 'away' : 'home', text: `Penalty to ${s.name}, but ${gk.name} saves from ${surname(tk.name)}!` }); }
          else push(lm, { minute: m, type: 'chance', side: key, text: `Penalty to ${s.name}... and ${tk.name} puts it wide!` });
        }
      }
    }
    if (rng.chance(0.6 * press[si] * per)) {
      const side:CornerSide|undefined=hasRestartVariants(s.routines,'fk')||hasRestartVariants(other.routines,'fkDefence')?(rng.chance(.5)?'left':'right'):undefined;
      const R = restartRoutineForSide(s.routines,'fk',side), D=restartRoutineForSide(other.routines,'fkDefence',side), ff = R ? freeKickFactor(R, aerialOf(lm, s)) : undefined;
      const tk = setPieceTaker(lm,s,'fk',undefined,R?.fkTaker);
      if(tk){noteRoutine(lm,si as 0|1,'fk',R);noteRoutine(lm,(1-si) as 0|1,'fkDefence',D);}
      const fkDefenders=onPitch(other).map(id=>lm.players[id]).filter(p=>POS_GROUP[p.pos]!=='GK');
      const protection = defensiveFreeKickFactor(D,R,fkDefenders.map(p=>p.fa??p.attrs))*restartDefenceFactor(D,'fkDefence',R,fkDefenders.map(p=>({id:p.id,attrs:p.fa??p.attrs})));
      if (tk && ff && ff.cross) {
        const candidates = recipients.filter((x) => x !== tk);
        if (candidates.length) {
          const header = rng.weighted(candidates, (x) => freeKickRecipientWeight(R!,x.id,x.fa??x.attrs,x.attrs.Heading * (POS_GROUP[x.pos] === 'CB' || POS_GROUP[x.pos] === 'ST' ? 2 : 1)) * specialistReceiverFactor(R,x.id,x.fa??x.attrs,'fk') * restartReceiverFactor(R,'fk',x.id));
          const p = (R?.fk==='short'?freeKickChance(tk)*0.65:cornerChance(tk)) * ff.cross * protection * restartAttackFactor(R,'fk',candidates.map(p=>({id:p.id,attrs:p.fa??p.attrs}))) * routineLearningFactor(R,'fk') * routineLearningFactor(D,'fkDefence');
          lm.stats.xg[si] += p;
          const scored = rng.chance(setPieceConversion(p, freeKickExecution(R!,header.fa??header.attrs), header.attrs.Composure, reflexes));
          recordSetPiece(lm,si as 0|1,'free kick',p,scored,tk.id,header.id,side);
          if (scored) {
            noteChance(lm, si as 0 | 1, 'free kick', true, surname(header.name));
            scoreSetPiece(header, tk, 'goal', R?.fk==='short'?`${tk.name} rolls the free kick to ${header.name}, who fires it home!`:`${tk.name} swings the free kick in and ${header.name} heads home!`);
          } else breakAway(lm, rng, key, R!, m, undefined, tk.id,'fk');
        } else recordSetPiece(lm,si as 0|1,'free kick',0,false,tk.id,undefined,side);
      } else if (tk) {
        const p = freeKickChance(tk) * (ff ? ff.direct : 1) * protection * routineLearningFactor(R,'fk') * routineLearningFactor(D,'fkDefence');
        lm.stats.xg[si] += p;
        const scored = rng.chance(setPieceConversion(p, 10, tk.attrs.Composure, reflexes));
        recordSetPiece(lm,si as 0|1,'free kick',p,scored,tk.id,tk.id,side);
        if (scored) { noteChance(lm, si as 0 | 1, 'free kick', true, surname(tk.name)); scoreSetPiece(tk, undefined, 'goal', `Free kick, 25 yards out... ${tk.name} bends it over the wall and in!`); }
        else if (rng.chance(0.25)) { noteChance(lm, si as 0 | 1, 'free kick', false, surname(tk.name)); lm.stats.shots[si]++; push(lm, { minute: m, type: 'chance', side: key, text: `${tk.name}'s free kick clips the top of the wall.` }); }
      }
    }
    if (rng.chance(5 * press[si] * ef.corners * per)) {
      lm.stats.corners[si]++;
      const side:CornerSide|undefined = s.routines?.takerPriorities?.cornerLeft?.length || s.routines?.takerPriorities?.cornerRight?.length || hasCornerVariants(s.routines,'attack') || hasCornerVariants(other.routines,'defence') ? (rng.chance(0.5) ? 'left' : 'right') : undefined;
      const tk = setPieceTaker(lm, s, 'corner', side);
      const R = cornerRoutineForSide(s.routines,side,'attack');
      const D = cornerRoutineForSide(other.routines,side,'defence');
      noteRoutine(lm,si as 0|1,'corner',R);noteRoutine(lm,(1-si) as 0|1,'cornerDefence',D);
      const candidates = recipients.filter((x) => x !== tk);
      if (tk && candidates.length) {
        const edge = R?.corner === 'edge' || R?.corner === 'second-ball';
        const outlet = D?.cornerOutlet;
        const defenders = onPitch(other).map(id=>lm.players[id]).filter(p=>POS_GROUP[p.pos]!=='GK');
        const forward = defenders.find(p=>p.id===outlet);
        const protection = defensiveCornerFactor(D,R,defenders.filter(p=>p!==forward).map(p=>p.fa??p.attrs),!!forward) * specialistDefenceFactor(D,R,defenders.filter(p=>p!==forward).map(p=>({id:p.id,attrs:p.fa??p.attrs}))) * restartDefenceFactor(D,'cornerDefence',R,defenders.filter(p=>p!==forward).map(p=>({id:p.id,attrs:p.fa??p.attrs})));
        const p = cornerChance(tk) * (R ? cornerFactor(R, aerialOf(lm, s)) : 1) * (edge ? 1 : we.setPiece) * protection * restartAttackFactor(R,'corner',candidates.map(p=>({id:p.id,attrs:p.fa??p.attrs}))) * routineLearningFactor(R,'corner') * routineLearningFactor(D,'cornerDefence');
        const shooter = rng.weighted(candidates, (x) => cornerRecipientWeight(R, x.id, x.fa ?? x.attrs, edge ? (x.fa?.['Long Shots'] ?? 10) ** 2 : x.attrs.Heading * (POS_GROUP[x.pos] === 'CB' || POS_GROUP[x.pos] === 'ST' ? 2 : 1) * (roleAt(s, x.id) === 'tf' ? 2 : 1)) * specialistReceiverFactor(R,x.id,x.fa??x.attrs,'corner') * restartReceiverFactor(R,'corner',x.id));
        const execution = cornerExecution(R, shooter.fa ?? shooter.attrs);
        lm.stats.xg[si] += p;
        const scored = rng.chance(setPieceConversion(p, execution, shooter.attrs.Composure, reflexes));
        recordSetPiece(lm,si as 0|1,'corner',p,scored,tk.id,shooter.id,side);
        if (scored) {
          noteChance(lm, si as 0 | 1, 'corner', true, surname(shooter.name));
          scoreSetPiece(shooter, tk, 'goal', R?.corner === 'second-ball' ? `${shooter.name} reacts first to the loose clearance and scores!` : edge ? `A short corner, cut back to ${shooter.name}, who drills it in from the edge of the box!` : `${tk.name} whips in the corner and ${shooter.name} heads it home!`);
        } else if (R || forward) breakAway(lm, rng, key, R ?? {corner:'mixed',fk:'mixed',bodies:'normal'}, m, forward, tk.id);
      } else recordSetPiece(lm,si as 0|1,'corner',0,false,tk?.id,undefined,side);
    }
    // Explicitly configured throw-ins simulate a small attacking subset, not all touchline restarts.
    if (hasAttackingThrowRoutine(s.routines) && recipients.length > 1 && rng.chance(3 * press[si] * per)) {
      const side:CornerSide|undefined=hasRestartVariants(s.routines,'throwIn')||hasRestartVariants(other.routines,'throwDefence')?(rng.chance(.5)?'left':'right'):undefined;
      const throwRoutine=restartRoutineForSide(s.routines,'throwIn',side), D=restartRoutineForSide(other.routines,'throwDefence',side);
      // Mixed flanks still represent ordinary, unmodeled touchline restarts.
      if(throwRoutine?.throwIn&&throwRoutine.throwIn!=='mixed'){
      const taker = recipients.find(p=>p.id===throwRoutine.throwTaker) ?? recipients.slice().sort((a,b)=>{
        const quality=(p:Snap)=>throwRoutine.throwIn==='long'?(p.fa?.['Long Throws']??10)+(p.fa?.Strength??10):throwRoutine.throwIn==='quick'?(p.fa?.Decisions??10)+p.attrs.Passing:p.attrs.Passing+(p.fa?.Technique??10);
        return quality(b)-quality(a);
      })[0];
      const receiver = rng.weighted(recipients.filter(p=>p!==taker),p=>throwReceiverWeight(throwRoutine,p.id,p.fa??p.attrs)*restartReceiverFactor(throwRoutine,'throwIn',p.id));
      noteRoutine(lm,si as 0|1,'throwIn',throwRoutine);noteRoutine(lm,(1-si) as 0|1,'throwDefence',D);
      const profile = throwInProfile(throwRoutine,taker.fa??taker.attrs,receiver.fa??receiver.attrs,D,onPitch(other).map(id=>lm.players[id]).filter(p=>POS_GROUP[p.pos]!=='GK').map(p=>p.fa??p.attrs));
      if(rng.chance(profile.retention) && rng.chance(profile.shot)) {
        const xg=profile.xg*restartAttackFactor(throwRoutine,'throwIn',recipients.filter(p=>p!==taker).map(p=>({id:p.id,attrs:p.fa??p.attrs})))*restartDefenceFactor(D,'throwDefence',throwRoutine,onPitch(other).map(id=>lm.players[id]).filter(p=>POS_GROUP[p.pos]!=='GK').map(p=>({id:p.id,attrs:p.fa??p.attrs})))*routineLearningFactor(throwRoutine,'throwIn')*routineLearningFactor(D,'throwDefence');
        lm.stats.xg[si]+=xg;
        const scored=rng.chance(setPieceConversion(xg,profile.execution,receiver.attrs.Composure,reflexes));
        recordSetPiece(lm,si as 0|1,'throw-in',xg,scored,taker.id,receiver.id,side);
        noteChance(lm,si as 0|1,'throw-in',scored,surname(receiver.name));
        if(scored) scoreSetPiece(receiver,taker,'goal',`${receiver.name} scores after a ${throwRoutine.throwIn} throw-in from ${taker.name}!`);
        else {
          lm.stats.shots[si]++;
          if(rng.chance(.3)){lm.stats.onTarget[si]++;if(keeper)lm.perf[keeper.id].saves++;}
        }
      } else recordSetPiece(lm,si as 0|1,'throw-in',0,false,taker.id,receiver.id,side);
      }
    }
    // closing a player down means more fouls; a shout can fire players up or calm them
    const hard = (1 + 0.06 * ((si === 0 ? H : A).sp.tacklers)) * (s.shout ? s.shout.fouls : 1) * (si===0?oiH.fouls:oiA.fouls) * we.fouls;
    if (s.shout && m >= s.shout.until) { s.boost = Math.round((s.boost / s.shout.factor) * 10000) / 10000; delete s.shout; }
    // Bookings are outcomes of fouls, not independent incidents.
    if (rng.chance((lm.derby ? 15 : 11) * ef.fouls * hard * per)) {
      lm.stats.fouls[si]++;
      const ref = lm.referee?.strictness ?? 1;
      const chances = foulDiscipline(ref, hard, !!lm.derby);
      const p = rng.weighted(pl, (x) => Math.max(0.1, x.attrs.Aggression + (POS_GROUP[x.pos] === 'GK' ? -15 : 0)) * (x.hothead ? 1.8 : 1));
      const perf = lm.perf[p.id];
      const roll = rng.next();
      if (roll < chances.red && POS_GROUP[p.pos] !== 'GK') {
        sendOff(lm, key, p.id, m, `Straight red! ${p.name} is off for a dangerous tackle.`);
      } else if (roll < chances.red + chances.yellow) {
        if (perf.card === 'yellow') {
          if (rng.chance(chances.secondYellow)) sendOff(lm, key, p.id, m, `${p.name} is sent off for a second yellow card!`);
        } else if (!perf.card) {
          const opponents = onPitch(other);
          const victim = opponents.length ? lm.players[rng.pick(opponents)] : undefined;
          perf.card = 'yellow';
          push(lm, { minute: m, type: 'yellow', side: key, playerId: p.id, player: surname(p.name), text: `${p.name} is booked for a late challenge${victim ? ` on ${surname(victim.name)}` : ''}.` });
        }
      }
    }
    // injuries (tired players more often): one draw against the side's total risk, then who it was
    let riskSum = 0;
    for (const p of pl) riskSum += (p.condition < 70 ? 1.8 : 1) * (0.6 + p.injuryProneness / 25);
    if (rng.chance((0.08 / 11) * per * s.injury * riskSum)) {
      const p = rng.weighted(pl, (x) => (x.condition < 70 ? 1.8 : 1) * (0.6 + x.injuryProneness / 25));
      {
        lm.perf[p.id].injured = true;
        push(lm, { minute: m, type: 'injury', side: key, playerId: p.id, player: surname(p.name), text: `${p.name} pulls up and has to be replaced.` });
        const slot = slotsOf(s.formation)[s.xi.indexOf(p.id)];
        const rep = s.subsUsed < MAX_SUBS ? bestReplacement(lm, s, slot) : undefined;
        if (rep) substitute(lm, key, p.id, rep.id, true);
        else { s.xi[s.xi.indexOf(p.id)] = null; lm.perf[p.id].offAt = m; }
      }
    }
    // fatigue
    for (let i = 0; i < s.xi.length; i++) {
      const id = s.xi[i];
      if (!id) continue;
      const p = lm.players[id];
      const pp = phaseRoleAt(s,'defence',i)?.pi?.press;
      p.condition = Math.max(20, p.condition - (0.26 + (20 - p.attrs.Stamina) * 0.012) * ef.fatigue * (si===0?trapH.fatigue*oiH.fatigue:trapA.fatigue*oiA.fatigue) * (pp === 'more' ? 1.2 : pp === 'less' ? 0.9 : 1) * k * we.fatigue);
    }
    // Computer sides use the three legal substitution windows (60', 70', 80').
    // The first two windows can include a double change; the final window uses the last available slot.
    if (!s.user && (crossed(60) || crossed(70) || crossed(80)) && s.subsUsed < MAX_SUBS) {
      const changes = crossed(60) || crossed(70) ? 2 : 1;
      for (let n = 0; n < changes && s.subsUsed < MAX_SUBS; n++) {
        const plan = aiSubstitutionPlan(lm, key);
        if (!plan) break;
        substitute(lm, key, plan.offId, plan.onId);
      }
    }
  });

  if(lm.scoreStates&&beforeAutomationXg)recordScoreState(lm.scoreStates,m-previousMinute,before,lm.score,beforeAutomationXg,lm.stats.xg,[lm.home,lm.away]);
  if(lm.analysis&&beforeAutomationXg)for(const si of [0,1] as const){
    const side=si===0?lm.home:lm.away,state=side.automation;
    const outcome={goalsFor:lm.score[si]-before[si],goalsAgainst:lm.score[1-si]-before[1-si],xgFor:lm.stats.xg[si]-beforeAutomationXg[si],xgAgainst:lm.stats.xg[1-si]-beforeAutomationXg[1-si]};
    if(side.user&&lm.analysis.tacticalPeriods)recordTacticalPeriod(lm.analysis.tacticalPeriods[si],{base:side.formation,attack:phaseFormation(side,'attack'),defence:phaseFormation(side,'defence')},previousMinute+1,m,outcome);
    if(state?.enabled&&state.active!==null){
      const periods=lm.analysis.automationPeriods??=[[],[]];
      recordAutomationMinute(periods[si],state,m,outcome);
    }
  }
  if (lm.analysis) lm.analysis.xg.push([Math.round(lm.stats.xg[0] * 100) / 100, Math.round(lm.stats.xg[1] * 100) / 100]);
  if (crossed(45)) push(lm, { minute: 45, type: 'whistle', text: `Half time: ${lm.home.name} ${lm.score[0]}–${lm.score[1]} ${lm.away.name}.` });
  // late drama: a goal from the 88th minute that wins it or saves it
  if (m >= 88) (['home', 'away'] as const).forEach((key, si) => {
    if (lm.score[si] === before[si]) return;
    const nowLead = lm.score[si] - lm.score[1 - si], was = before[si] - before[1 - si];
    if (nowLead === 1 && was <= 0) push(lm, { minute: m, type: 'chance', side: key, text: `Late drama: ${lm[key].name} snatch the lead!` });
    else if (nowLead === 0 && was < 0) push(lm, { minute: m, type: 'chance', side: key, text: lm.knockout ? `Late drama: ${lm[key].name} draw level!` : `Late drama: ${lm[key].name} rescue a point!` });
  });
  if (m >= 90 && lm.added === undefined) {
    lm.added = addedTime(lm, rng);
    push(lm, { minute: 90, type: 'whistle', text: `${lm.added} minutes of added time.` });
  }
  if (lm.added !== undefined && m >= 90 + lm.added) finish(lm, rng);
  lm.rng = rng.state();
}

function sendOff(lm: LiveMatch, key: SideKey, id: string, m: number, text: string) {
  const s = lm[key];
  lm.perf[id].card = 'red'; lm.perf[id].offAt = m;
  s.xi[s.xi.indexOf(id)] = null;
  push(lm, { minute: m, type: 'red', side: key, playerId: id, player: surname(lm.players[id].name), text });
}

function finish(lm: LiveMatch, rng: Rng) {
  lm.done = true;
  push(lm, { minute: lm.minute, type: 'whistle', text: `Full time: ${lm.home.name} ${lm.score[0]}–${lm.score[1]} ${lm.away.name}.` });
  // a tie you are in goes to a shootout you manage, kick by kick; computer-only ties are settled at once
  if (lm.knockout && lm.score[0] === lm.score[1] && (lm.home.user || lm.away.user)) { startShootout(lm); return; }
  if (lm.knockout && lm.score[0] === lm.score[1]) {
    const taker = (s: LiveSide) => { const ps = onPitch(s).slice(1).map((id) => lm.players[id]); return ps.reduce((a, p) => a + p.attrs.Composure + p.attrs.Penalties, 0) / Math.max(1, ps.length) / 40; };
    const keeper = (s: LiveSide) => { const g = s.xi[0] ? lm.players[s.xi[0]!] : undefined; return g ? (g.attrs['One on Ones'] + g.attrs.Reflexes) / 40 : 0.3; };
    const pH = clamp(0.72 + taker(lm.home) * 0.12 - keeper(lm.away) * 0.1, 0.55, 0.9), pA = clamp(0.72 + taker(lm.away) * 0.12 - keeper(lm.home) * 0.1, 0.55, 0.9);
    let h = 0, a = 0;
    for (let i = 0; i < 5; i++) { if (rng.chance(pH)) h++; if (rng.chance(pA)) a++; }
    while (h === a) { const x = rng.chance(pH), y = rng.chance(pA); if (x) h++; if (y) a++; }
    lm.pens = [h, a];
    push(lm, { minute: 90, type: 'whistle', text: `${h > a ? lm.home.name : lm.away.name} win ${Math.max(h, a)}–${Math.min(h, a)} on penalties.` });
  }
}

/** Current rating for a player (used live and at full time). */
export function ratingOf(lm: LiveMatch, id: string, key: SideKey) {
  const p = lm.perf[id];
  const si = key === 'home' ? 0 : 1;
  const gf = lm.score[si], ga = lm.score[1 - si];
  const played = (p.offAt ?? lm.minute) - p.onAt;
  const share = clamp(played / 90, 0, 1);
  let r = p.base + p.goals * 1.1 + p.assists * 0.6 + Math.min(p.saves, 6) * 0.12 - (p.card === 'yellow' ? 0.2 : p.card === 'red' ? 1.2 : 0);
  r += (gf > ga ? 0.35 : gf < ga ? -0.3 : 0) * share;
  const slot = lm[key].xi.includes(id) ? slotsOf(lm[key].formation)[lm[key].xi.indexOf(id)] : undefined;
  if (lm.done && ga === 0 && slot && (ROLE[slot] === 'def' || ROLE[slot] === 'gk') && share > 0.6) r += 0.4;
  return Math.round(clamp(r, 4.5, 10) * 10) / 10;
}

/** Finishes the simulation if needed (no more user input) and converts to a stored result. */
export function runToEnd(lm: LiveMatch) { while (!lm.done) tick(lm); }

/** Change phase shape without moving the XI; a plan for the old phase slots is cleared. */
export function changePhaseShape(lm: LiveMatch, key: SideKey, phase: 'attack' | 'defence', formation?: Formation) {
  if (lm.done || (formation && !isFormation(formation))) return;
  const s = lm[key];
  const next = formation === s.formation ? undefined : formation;
  const field = phase === 'attack' ? 'attFormation' : 'defFormation';
  if (s[field] === next) return;
  s[field] = next;
  delete s[phaseRoleField(phase)];
  if(s.automation)pauseForManualChange(s);
  strengthCache.delete(s);
  staticCache.delete(s);
}

/** Apply an explicit policy during a match, retaining the opponent-specific targets. */
export function changeLivePressing(lm:LiveMatch,key:SideKey,change:Partial<PressingPolicy>){
  if(lm.done)return;
  const s=lm[key];
  const prior:PressingPlan=s.pressingPlan??{trap:'none',distribution:'normal',targets:[]};
  s.pressingPlan=resolvePressingPlan(undefined,{...prior,...change});
  s.pressingOverride=true;
}
export function resetLivePressing(lm:LiveMatch,key:SideKey){
  if(lm.done)return;
  const s=lm[key];s.pressingPlan=resolvePressingPlan(s.pressingBase);s.pressingOverride=false;
}

/** Switches a side to another tactic mid-match: the players on the pitch move into the new shape (best fit
    first; a side down to ten leaves an attacking slot empty), with its roles and instructions. */
export function changeTactic(lm: LiveMatch, key: SideKey, tc: { formation: Formation; defFormation?: Formation; attFormation?: Formation; roles?: SlotRole[]; instr?: Instructions; name?: string; pressing?: PressingPolicy; movement?: MovementPolicy; automation?:AutomationPlan } & PhaseRolePlan) {
  if (lm.done || !isFormation(tc.formation)) return;
  const s = lm[key];
  const onField = onPitch(s);
  const slots = slotsOf(tc.formation);
  const order = slots.map((_, i) => i).sort((a, b) => ['gk', 'def', 'mid', 'att'].indexOf(ROLE[slots[a]]) - ['gk', 'def', 'mid', 'att'].indexOf(ROLE[slots[b]]));
  const xi: Array<string | null> = new Array(slots.length).fill(null);
  const pool = [...onField];
  for (const i of order) {
    if (!pool.length) break;
    let best = 0, bs = -1;
    pool.forEach((id, j) => { const p = lm.players[id]; const v = p.ability * fitFor(p as unknown as Player, slots[i]); if (v > bs) { bs = v; best = j; } });
    xi[i] = pool.splice(best, 1)[0];
  }
  s.formation = tc.formation;
  // then fix any greedy misplacements (the empty slot of a sent-off player stays empty)
  const improved = improveLineup(xi.map((x) => x ?? ''), slots, onField.map((id) => lm.players[id] as unknown as Player));
  s.xi = improved.map((x) => x || null);
  s.roles = fixRoles(tc.formation, tc.roles);
  if (tc.instr) s.instr = { ...tc.instr };else if(s.automation?.enabled)s.instr=pauseAutomation(s.automation);
  s.attFormation = tc.attFormation && tc.attFormation !== tc.formation ? tc.attFormation : undefined;
  s.defFormation = tc.defFormation && tc.defFormation !== tc.formation ? tc.defFormation : undefined;
  const plans=normalizedPhasePlans(tc);s.attRoles=plans.attRoles;s.defRoles=plans.defRoles;
  s.automation=s.user?createAutomation(tc.automation,s.instr,s):undefined;
  updateAutomation(lm,key);
  // Fixture and explicit touchline overrides take precedence, including legacy saved matches.
  s.movementPolicy=tc.movement?normalizeMovementPolicy(tc.movement):undefined;
  s.pressingBase=tc.pressing?{...tc.pressing}:undefined;
  if(!(s.pressingOverride??!!s.pressingPlan)){s.pressingPlan=resolvePressingPlan(tc.pressing);s.pressingOverride=false;}
  strengthCache.delete(s);
  staticCache.delete(s);
  push(lm, { minute: lm.minute, type: 'chance', side: key, text: `${s.name} change it up${tc.name ? ` (${tc.name})` : ''}: now ${formationLabel(tc.formation)}.` });
}

export function toResult(lm: LiveMatch, homeId: string, awayId: string): { result: MatchResult; conditions: Record<string, number> } {
  if (lm.shootout && !lm.pens) while (!lm.pens) takeKick(lm); // a shootout left unfinished is played out
  const side = (key: SideKey): PlayerRating[] => Object.entries(lm.perf)
    .filter(([id]) => lm.sideOf[id] === key)
    .map(([id, p]) => ({ playerId: id, rating: ratingOf(lm, id, key), goals: p.goals, assists: p.assists, card: p.card, subbedOff: p.offAt !== undefined && p.card !== 'red' ? p.offAt : undefined, subbedOn: p.onAt > 0 ? p.onAt : undefined, injured: p.injured, minutes: (p.offAt ?? 90) - p.onAt }));
  const mins = Math.max(1, lm.minute);
  const conditions: Record<string, number> = {};
  for (const [id, p] of Object.entries(lm.players)) if (lm.perf[id]) conditions[id] = Math.round(p.condition);
  const winnerId = lm.knockout ? (lm.score[0] !== lm.score[1] ? (lm.score[0] > lm.score[1] ? homeId : awayId) : lm.pens && lm.pens[1] > lm.pens[0] ? awayId : homeId) : undefined;
  return {
    result: {
      ...(lm.scoreStates?{scoreStates:lm.scoreStates}:{}),
      tacticalSnapshot: { model:'live', sides:[{formation:lm.home.formation,passing:lm.home.instr?.passing,press:lm.home.instr?.press,mentality:lm.home.instr?.mentality},{formation:lm.away.formation,passing:lm.away.instr?.passing,press:lm.away.instr?.press,mentality:lm.away.instr?.mentality}] },
      score: [...lm.score] as [number, number], pens: lm.pens, winnerId,
      events: [...lm.events].sort((a, b) => a.minute - b.minute || a.order - b.order),
      stats: {
        possession: [Math.round(lm.stats.possession / mins), 100 - Math.round(lm.stats.possession / mins)],
        shots: lm.stats.shots, onTarget: lm.stats.onTarget, xg: [Math.round(lm.stats.xg[0] * 100) / 100, Math.round(lm.stats.xg[1] * 100) / 100],
        corners: lm.stats.corners, fouls: lm.stats.fouls,
        yellow: [count(lm, 'home', 'yellow'), count(lm, 'away', 'yellow')], red: [count(lm, 'home', 'red'), count(lm, 'away', 'red')],
        passAcc: [Math.round(lm.stats.passAcc[0] / mins), Math.round(lm.stats.passAcc[1] / mins)],
      },
      ratings: { home: side('home'), away: side('away') },
      ...(lm.analysis ? { analysis: lm.analysis } : {}),
    },
    conditions,
  };
}

const count = (lm: LiveMatch, key: SideKey, c: 'yellow' | 'red') => Object.entries(lm.perf).filter(([id, p]) => lm.sideOf[id] === key && p.card === c).length;

/* ---------- team talks ---------- */
export type TalkTone = 'encourage' | 'demand' | 'calm';
export const TALKS: Array<{ tone: TalkTone; label: string }> = [
  { tone: 'encourage', label: 'Encourage: “Go out and enjoy it”' },
  { tone: 'demand', label: 'Demand more: “I expect a reaction”' },
  { tone: 'calm', label: 'Keep calm: “Stick to the plan”' },
];

/** Whether the match is waiting for the user's team talk (kickoff or half-time). */
export function talkDue(lm: LiveMatch, key: SideKey) {
  if (!lm[key].user || lm.done) return null;
  if (lm.minute === 0 && !lm.talks?.pre) return 'pre' as const;
  if (lm.minute === 45 && !lm.talks?.ht) return 'ht' as const;
  return null;
}

/** Gives a team talk: the effect depends on the situation, and the players' reaction goes into the commentary. */
export function teamTalk(lm: LiveMatch, key: SideKey, tone: TalkTone | 'skip') {
  const when = talkDue(lm, key);
  if (!when) return;
  (lm.talks ??= {})[when] = tone === 'skip' ? 'calm' : tone;
  if (tone === 'skip') return;
  const us = lm[key], them = lm[key === 'home' ? 'away' : 'home'];
  const avg = (s: LiveSide) => { const ids = s.xi.filter((x): x is string => !!x); return ids.reduce((a, id) => a + lm.players[id].ability, 0) / Math.max(1, ids.length); };
  const diff = when === 'pre' ? (avg(us) - avg(them)) / 10 : (key === 'home' ? lm.score[0] - lm.score[1] : lm.score[1] - lm.score[0]);
  const situation = diff > 0.5 ? 'ahead' : diff < -0.5 ? 'behind' : 'level';
  // what works: calm when on top, a demand when behind, encouragement when it's even (or as underdogs before kickoff)
  const table: Record<string, Record<TalkTone, number>> = {
    ahead: { calm: 0.03, encourage: 0.01, demand: -0.015 },
    level: { calm: 0, encourage: 0.025, demand: 0.015 },
    behind: when === 'pre' ? { calm: 0.005, encourage: 0.03, demand: -0.02 } : { calm: -0.01, encourage: 0.015, demand: 0.035 },
  };
  const rng = createRng(lm.rng ^ 0x7a1c);
  const effect = (table[situation][tone] + rng.normal(0, 0.006)) * (us.talk ?? 1);
  us.boost = Math.round(us.boost * (1 + effect) * 10000) / 10000;
  const reaction = effect > 0.02 ? 'The players look fired up.' : effect > 0.005 ? 'The players respond well.' : effect > -0.005 ? 'The players seem unmoved.' : 'The message doesn’t land; heads drop in the dressing room.';
  push(lm, { minute: lm.minute, type: 'whistle', side: key, text: `${when === 'pre' ? 'Team talk' : 'Half-time team talk'} (${tone === 'encourage' ? 'encourage' : tone === 'demand' ? 'demand more' : 'keep calm'}): ${reaction}` });
}

/* ---------- touchline shouts and opposition instructions ---------- */
export type ShoutKind = 'demand' | 'encourage' | 'fireup' | 'calm' | 'focus';
export const SHOUTS: Array<{ kind: ShoutKind; label: string; desc: string }> = [
  { kind: 'demand', label: 'Demand more', desc: 'Works when behind or level; irritates a side that is cruising.' },
  { kind: 'encourage', label: 'Encourage', desc: 'A safe lift, a little more when things are going against you.' },
  { kind: 'fireup', label: 'Fire up', desc: 'A real lift, but more fouls and cards.' },
  { kind: 'calm', label: 'Calm down', desc: 'Protects a late lead and cools tempers; flat when chasing a game.' },
  { kind: 'focus', label: 'Focus', desc: 'Concentration for the closing stages: best late on.' },
];
export const OPP_INSTR: Array<{ id: OppInstr; label: string; desc: string }> = [
  { id: 'tight', label: 'Tight-mark', desc: 'Far fewer chances for him; one of ours is tied up (a small cost).' },
  { id: 'close', label: 'Close down', desc: 'Press his receiving and passing; costs energy and increases foul risk.' },
  { id: 'foot', label: 'Show onto weaker foot', desc: 'Limit his technical options. Footedness is not modeled yet; technique is a proxy.' },
  { id: 'exploit', label: 'Target weak defender', desc: 'Focus attacks on his defensive weakness, risking exposure elsewhere.' },
];
export const SHOUT_EVERY = 10, SHOUT_LASTS = 10;

/** Minutes until another shout is allowed (0 = now). */
export const shoutCooldown = (lm: LiveMatch, key: SideKey) => { const l = lm[key].lastShout; return l === undefined ? 0 : Math.max(0, l + SHOUT_EVERY - lm.minute); };

/** Gives a touchline shout. Its effect depends on the score and the minute; returns how it went. */
export function shout(lm: LiveMatch, key: SideKey, kind: ShoutKind): string | null {
  const s = lm[key];
  if (lm.done || shoutCooldown(lm, key)) return null;
  const si = key === 'home' ? 0 : 1, diff = lm.score[si] - lm.score[1 - si], m = lm.minute;
  let f = 1, fouls = 1, text = '';
  if (kind === 'demand') { f = diff < 0 ? 1.03 : diff === 0 ? 1.015 : diff >= 2 ? 0.985 : 1.005; text = diff >= 2 ? 'The players look irritated: they think they are doing fine.' : diff < 0 ? 'The players respond: they push for a way back.' : 'The players lift the tempo.'; }
  if (kind === 'encourage') { f = diff < 0 ? 1.015 : 1.01; text = 'The players appreciate the support.'; }
  if (kind === 'fireup') { f = 1.025; fouls = 1.3; text = 'The players are fired up, flying into tackles.'; }
  if (kind === 'calm') { f = diff > 0 && m >= 70 ? 1.02 : diff < 0 ? 0.99 : 1.005; fouls = 0.8; text = diff > 0 && m >= 70 ? 'The players settle and manage the game.' : diff < 0 ? 'It takes the edge off just when you need it.' : 'The players settle down.'; }
  if (kind === 'focus') { f = m >= 75 ? 1.02 : 1.005; text = m >= 75 ? 'Heads switched on for the closing stages.' : 'A reminder to concentrate.'; }
  f = 1 + (f - 1) * (s.talk ?? 1);
  if (s.shout) s.boost = s.boost / s.shout.factor; // replaces a shout still running
  s.boost = Math.round(s.boost * f * 10000) / 10000;
  s.shout = { kind, until: m + SHOUT_LASTS, factor: f, fouls };
  s.lastShout = m;
  push(lm, { minute: Math.max(1, m), type: 'chance', side: key, text: `${SHOUTS.find((x) => x.kind === kind)!.label} from the touchline: ${text.toLowerCase()}` });
  return text;
}

/** Migrate old in-progress touchline instruction costs once. New costs are evaluated only for active targets. */
function upgradeOppositionCost(us:LiveSide,them:LiveSide){
  if(them.oppositionDynamic||!them.instrOn)return;
  const tight=Object.values(them.instrOn).filter(mode=>mode==='tight').length;
  if(tight)us.boost=Math.round(us.boost/Math.pow(.995,tight)*10000)/10000;
  them.oppositionDynamic=true;
}
/** Sets or clears an opposition instruction; unavailable targets have no match effect. */
export function setOppInstr(lm: LiveMatch, key: SideKey, playerId: string, instr: OppInstr | null): string | null {
  const us = lm[key], them = lm[key === 'home' ? 'away' : 'home'];
  upgradeOppositionCost(us,them);
  const cur = { ...(them.instrOn ?? {}) };
  if(instr&&(!OPP_INSTR_IDS.includes(instr)||!onPitch(them).includes(playerId)||POS_GROUP[lm.players[playerId]?.pos]==='GK'))return 'Choose an opposition outfield player.';
  if (instr && !cur[playerId] && Object.keys(cur).length >= OPP_INSTRUCTION_LIMIT) return 'Two opposition instructions at most.';
  if (instr) cur[playerId] = instr; else delete cur[playerId];
  them.instrOn = cur;them.oppositionDynamic=true;
  return null;
}

/* ---------- set-piece routines (your side) ---------- */
function aerialOf(lm: LiveMatch, s: LiveSide) {
  return aerial(onPitch(s).map((id) => lm.players[id]).filter((p) => POS_GROUP[p.pos] !== 'GK').map((p) => p.fa ?? (p.attrs as Record<string, number>)));
}
/** With many players forward, a failed set piece can leave you open: the other side may break and score. */
function breakAway(lm: LiveMatch, rng: Rng, key: SideKey, r: Routines, m: number, outlet?: Snap, takerId?: string, kind:'corner'|'fk'='corner') {
  const risk = (outlet ? cornerCounterRisk(r,outlet.fa??outlet.attrs) : counterRisk(r)) * specialistCounterCover(r,onPitch(lm[key]).filter(id=>POS_GROUP[lm.players[id].pos]!=='GK' && id!==takerId).map(id=>({id,attrs:lm.players[id].fa??lm.players[id].attrs})));
  const adjustedRisk=risk*restartCounterFactor(r,kind,onPitch(lm[key]).filter(id=>POS_GROUP[lm.players[id].pos]!=='GK'&&id!==takerId).map(id=>({id,attrs:lm.players[id].fa??lm.players[id].attrs})));
  if (!adjustedRisk || !rng.chance(adjustedRisk)) return;
  const ok: SideKey = key === 'home' ? 'away' : 'home', oi = ok === 'home' ? 0 : 1;
  const runners = onPitch(lm[ok]).map((id) => lm.players[id]).filter((p) => POS_GROUP[p.pos] !== 'GK');
  const sc = rng.weighted(runners, (p) => (scorerWeight(lm[ok], p) + 0.1) * (p.id===outlet?.id?3:1));
  if (!sc) return;
  lm.perf[sc.id].goals++; lm.score[oi]++; lm.stats.shots[oi]++; lm.stats.onTarget[oi]++; lm.stats.xg[oi] += 0.35;
  push(lm, { minute: m, type: 'goal', side: ok, playerId: sc.id, player: surname(sc.name), score: [...lm.score] as [number, number], text: `Caught on the break from the set piece! ${sc.name} races clear and scores.` });
  noteChance(lm, oi as 0 | 1, 'counter', true, surname(sc.name));
}


/* ---------- penalty shootouts you manage ----------
   Five kicks each, taking turns (home first), then sudden death. You choose your order before the first kick and
   whether each of your takers places it or goes for power; the other side chooses for itself. A kick goes in about
   three times in four: more for a taker with good Penalties and Composure, less against a good keeper, and a little
   more if the choice beats the keeper's habit (a keeper who dives early is beaten by placement, one who waits and
   reads the kick by power). */
export type Aim = 'place' | 'power';
export interface ShootoutKick { side: 0 | 1; id: string; scored: boolean; aim: Aim; text: string }
export interface Shootout { order: [string[], string[]]; kicks: ShootoutKick[] }

/** A side's default order: its best penalty takers first, the keeper last. */
export function defaultOrder(lm: LiveMatch, key: SideKey): string[] {
  const ids = onPitch(lm[key]);
  const gk = lm[key].xi[0];
  const outfield = ids.filter(id=>id!==gk);
  const configured = lm[key].routines?.takerPriorities?.pen;
  const preferred = configured?.length ? orderedTakers(lm[key].routines,'pen',outfield,lm[key].takers?.pen) : [];
  return preferred.concat(outfield.filter(id=>!preferred.includes(id)).sort((a,b)=>penaltyChance(lm.players[b])-penaltyChance(lm.players[a])),gk&&ids.includes(gk)?[gk]:[]);
}
function startShootout(lm: LiveMatch) {
  lm.shootout = { order: [defaultOrder(lm, 'home'), defaultOrder(lm, 'away')], kicks: [] };
  push(lm, { minute: lm.minute, type: 'whistle', text: 'It goes to penalties.' });
}
/** The keeper's habit, from his attributes. */
export const keeperHabit = (lm: LiveMatch, key: SideKey): 'early' | 'reads' => { const g = lm[key].xi[0] ? lm.players[lm[key].xi[0]!] : undefined; return g && g.attrs.Composure >= 13 ? 'reads' : 'early'; };
/** Chance a kick goes in. */
export function kickChance(lm: LiveMatch, side: 0 | 1, id: string, aim: Aim) {
  const keeperKey: SideKey = side === 0 ? 'away' : 'home';
  const g = lm[keeperKey].xi[0] ? lm.players[lm[keeperKey].xi[0]!] : undefined;
  const keeper = g ? (g.attrs['One on Ones'] + g.attrs.Reflexes) / 40 : 0.3;
  const habit = keeperHabit(lm, keeperKey);
  const read = (aim === 'place' && habit === 'early') || (aim === 'power' && habit === 'reads') ? 0.05 : -0.03;
  return clamp(penaltyChance(lm.players[id]) + 0.03 - keeper * 0.12 + read, 0.5, 0.93);
}
/** Score so far, whether it is over, and who kicks next. */
export function shootoutState(lm: LiveMatch) {
  const so = lm.shootout;
  const score: [number, number] = [0, 0], taken: [number, number] = [0, 0];
  for (const k of so?.kicks ?? []) { taken[k.side]++; if (k.scored) score[k.side]++; }
  const side: 0 | 1 = taken[0] > taken[1] ? 1 : 0;
  let over = false;
  if (taken[0] <= 5 && taken[1] <= 5 && !(taken[0] === 5 && taken[1] === 5)) {
    // can either side still catch up within five kicks each?
    if (score[0] + (5 - taken[0]) < score[1] || score[1] + (5 - taken[1]) < score[0]) over = true;
  }
  if (taken[0] === taken[1] && taken[0] >= 5 && score[0] !== score[1]) over = true;
  const order = so ? so.order[side] : [];
  const next = order.length ? order[taken[side] % order.length] : undefined;
  return { score, taken, over, next: over ? undefined : { side, id: next } };
}
/** Your order (before the first kick): the ids given first, then anyone left out in the default order. */
export function setShootoutOrder(lm: LiveMatch, key: SideKey, ids: string[]) {
  const so = lm.shootout; if (!so || so.kicks.length) return;
  const all = defaultOrder(lm, key);
  const si = key === 'home' ? 0 : 1;
  so.order[si] = [...ids.filter((x) => all.includes(x)), ...all.filter((x) => !ids.includes(x))];
}
/** Takes the next kick (the aim is chosen for the computer's takers, or if not given). */
export function takeKick(lm: LiveMatch, aim?: Aim) {
  const so = lm.shootout; if (!so || lm.pens) return;
  const st = shootoutState(lm);
  if (st.over || !st.next?.id) { endShootout(lm); return; }
  const rng = createRng(lm.rng ^ (0x51ab + so.kicks.length * 7919));
  const { side, id } = st.next;
  const a: Aim = aim ?? (rng.chance(0.5) ? 'place' : 'power');
  const scored = rng.chance(kickChance(lm, side, id, a));
  const p = lm.players[id], key: SideKey = side === 0 ? 'home' : 'away';
  const gk = lm[side === 0 ? 'away' : 'home'].xi[0];
  const keeper = gk ? surname(lm.players[gk].name) : 'the keeper';
  const text = scored
    ? rng.pick(a === 'place' ? [`${p.name} rolls it into the corner.`, `${p.name} sends ${keeper} the wrong way.`] : [`${p.name} smashes it high into the net.`, `${p.name} hits it hard and true.`])
    : rng.pick(a === 'place' ? [`${keeper} reads it and saves from ${p.name}!`, `${p.name} drags it wide!`] : [`${p.name} blazes it over the bar!`, `${keeper} gets a strong hand to ${p.name}'s kick!`]);
  so.kicks.push({ side, id, scored, aim: a, text });
  push(lm, { minute: lm.minute, type: 'whistle', side: key, playerId: id, player: surname(p.name), text: `Penalty shootout: ${text}` });
  if (shootoutState(lm).over) endShootout(lm);
}
function endShootout(lm: LiveMatch) {
  const { score } = shootoutState(lm);
  lm.pens = score;
  push(lm, { minute: lm.minute, type: 'whistle', text: `${score[0] > score[1] ? lm.home.name : lm.away.name} win ${Math.max(...score)}–${Math.min(...score)} on penalties.` });
}

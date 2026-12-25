import { progressStaffAdvert, technicalReviewDay } from './staff-office';
import { directorReviewDay } from './director-recruitment';
import { progressContractRequest } from './contract-requests';
import { wantsOut } from './contracts';
import { applyAITransferRequests } from './ai-dissatisfaction';
import { boardCrisisEscalated, crisisEffects, progressManagerUnrest } from './manager-support';
import { progressPlayerTrust } from './player-trust';
import { integrationFeedback } from './integration-feedback';
import { applyDailyMorale } from './daily-morale';
import { progressRetirementPlans } from './retirement-plans';
import { pickAIBench } from './ai-bench';
import { recordDevelopmentAppearances, playingTimeDevelopmentFactor } from './playing-time-development';
import { aiRotationPressure, aiSelectionFactor } from './ai-selection';
import { communicationMatchFactor, workingLanguage } from './player-communication';
import { adaptationMatchFactor } from './player-adaptation';
import { applyDailyDevelopment } from './daily-development';
import { trainingLearningFactor } from './training-load';
import {progressMedicalPlans,medicalTrainingFactor} from './medical-plans';
import { rehabilitateDaily } from './daily-injury';
import { applyDailyRecovery, recoveryOf } from './daily-recovery';
import { applyDailyTraining } from './daily-training';
import {progressAIStaffMarket,aiStaffDevelopmentFactor} from './ai-staff-market';
import { applyDailyAITraining } from './daily-ai-training';
import { runScoutingEvent } from './scouting-event-transaction';
import { advanceIntraday } from './intraday-clock';
import { scheduleDailyEvent } from './daily-event-queue';
import { executeDueDailyEvents } from './daily-event-executor';
import { runDailyEvents } from './daily-events';
import { primaryRegistrationWindow } from './season-profiles';
import { hasIndependentLiveCalendar, installIndependentRollovers } from './live-independent-rollover';
import { develop } from './player-development';
export { develop } from './player-development';
import { celebrateCareerMilestones, CAREER_METRIC_LABELS } from './career-milestones';
import { recordIndependentPlayerStats } from './independent-player-stats';
import { cancelConflictingTestimonials, settleTestimonial } from './testimonials';
import { resolveRoundConflicts } from './round-conflict-resolution';
import { domesticProgress } from './domestic-progress';
import { claimWeeklySimulation } from './weekly-simulation';
import { recordDomesticCompletion } from './domestic-lifecycle';
import { recordValuations } from './valuation';
import { inAdministration } from './distress';
import { aiCanCommitWage, constrainedSquad, emergencyCoverageWage, RECOVERY_SQUAD_TEMPLATE } from './ai-wages';
import { recoverAIClub } from './financial-recovery';
import { initializeInheritedDebt, inheritedDebtWeekly } from './inherited-debt';
import { makeRumours, runMarket, spendable } from './market';
import { pName, tagNamesakes } from './namesakes';
import { costRatio, judgeSpending } from './rules';
import { storyDay } from './stories';
import { goalsWeek, judgeGoals, setGoals } from './goals';
import { settleContests } from './contests';
import { addSecondManager, asClub, forEachHuman, hotSeat, isHuman, otherCtx, type ManagerCtx } from './humans';
import { windowsFor, windowEventCandidates, windowEventKey, usesIndependentWindows } from './windows';
import { contractSeasonYear } from './contract-years';
import { independentMarketEvents } from './independent-market-events';
import { prepFor } from './opposition';
import { fixtureOppositionInstructions } from './opposition-plan';
import { fansAfterMatch, fansNewSeason, fansOf } from './fans';
import { atmosphereLift } from './matchday';
import { afterRivalMatch, rivalEdge, rivalsOf } from './rivals';
import { recordInjury, relapses, injuryDurationText } from './medical';
import { payAddOns } from './deals';
import { applyScenario, scenarioRollover, scenarioSeasonEnd } from './scenarios';
import { totalDebt, sponsorSeasonEnd, stadiumName } from './sponsors';
import { ensureCoefficients, updateCoefficients } from './coefficients';
import { finishDeadline } from './deadline';
import { youthDay, youthNews, youthPlayFactor } from './youthleague';
import { conditionsFor, effectOf } from './weather';
import { startGuide } from './guide';
import { keepMessage } from './prefs';
import { farewell, managerMaterial } from './legends';
import { AUTO_SIGN, makeCandidates, MAX_SIGN, regionFee, signIntake } from './youth';
import { affiliateSummer, feederDevelopment } from './affiliates';
import { checkContractPromises, summerWages } from './negotiation';
import { scoutingNetworkDay } from './network';
import { recordFixtureObservations } from './player-observations';
import {ageScoutingIntel} from './scouting-intel';
import {progressStaffCourses} from './staff-development';
import {progressStaffCareers} from './staff-career';
import {progressRecruitmentMeeting} from './recruitment-meetings';
import {progressStaffTalks} from './staff-negotiations';
import { matchOdds } from './preview';
import { postMatchConference, preMatchConference } from './press';
import { archiveReview, noteCourse } from './seasonreview';
import { checkBadge, managerExperience, motivationFactor, profileOf, youthCoaching } from './manager';
import { armbandFor, takersOf } from './leadership';
import { withDefaults, type Instructions } from './instructions';
import { makePredictions, predictedPos, previewMessage } from './preview';
import { bestRoles, fixRoles, type SlotRole } from './roles';
import { learnPartnerships } from './partnerships';
import { learnMatchRoutines } from './set-piece-training';
import { lineupKnowledgeFactor, learnAppearanceShapes } from './player-familiarity';
import { activePhaseRoles, activeShapes, activePressingPolicy, activeMovementPolicy, activeAutomation, snapshotTacticSelection, preferredBenchIds, ensureFamiliarity, familiarity, familiarityFactor, learnFromMatch, loadPreset, saveActive, switchTactic, weeklyFamiliarity } from './tactics';
import { addFormerPlayer, aiFormation, managerBoost, managerOf, managers, managersAfterSeason, midSeasonSackings, userTakesOver, weeklyAppointments } from './managers';
import { awardPremium, awardsMessage, seasonAwards } from './awards';
import { formatDate } from './fixtures';
import { available, fitFor, pickLineup, slotsOf, type Formation, type MatchMods } from './match';
import { AI_STEP, createLive, runToEnd, toResult, type LiveMatch } from './live';
import { quickResult } from './quickmatch';
import { clamp } from './ratings';
import { nationRanking, playSummer } from './international';
import { summerStep } from './summer';
import { jobOffers, managerReputation, tidySelection } from './nationaljob';
import { lapseOptions, monthlyLoanReports, returnLoans } from './loans';
import { afterFriendly, makeFriendlyOffers, sharpness, inHouseEdge, fadeFansAbroad } from './friendlies';
import { afterDerby, derbyName, REAL_RIVALRIES } from './rivalries';
import { REAL_REFEREES } from '../data/real/referees';
import { refereeFor } from './referees';
import { pickTv, tvFee } from './tv';
import { compsFor, eligibleBench, eligibleEleven, freezeLists, noteTrainingSeason, rulesFor } from './registration';
import { moraleBonus, styleTilt, talkMultiplier, youthDevelopmentBoost, youthIntakeBonus } from './style';
import { recordSeason } from './records';
import { afterMatch, afterSeason, afterTournament } from './achievements';
import { facilitiesOf, finishBuilding, trainingFacilityBoost, youthFacilityBonus } from './facilities';
import { dailyTransferRequest, weeklyMood, settlePlayingPromises, recordPlayingPromiseAppearances } from './media';
import { atmosphere, atmosphereFactor, weeklyDynamics } from './dynamics';
import { judgeVision, maybeTakeover, takeoverClub, renewVisionIfDone, visionOf } from './vision';
import { developmentBoost, specialistDevelopmentFactors, ensureSpecialistMarket, ensureStaffContracts, initStaff, progressStaffContracts, injuryLengthFactor, moraleRecoveryChance, recoveryBonus, refreshIndependentLegendPool, refreshPool, youthPotentialBonus } from './staff';
import { career, compensation, makeOffers, managerWage, midSeasonVerdict, seasonVerdict, vacanciesAfterSeason } from './career';
import { NATION, nationCode, nationName } from './nations';
import { reserveNames } from './namepools';
import { createRng } from './rng';
import { makePlayer, valueFor, wageFor, SQUAD_TEMPLATE } from './world';
import type { Club, CompId, Currency, Fixture, GameState, InboxMessage, MatchResult, Player, SeasonRecord, Trophy } from './types';
import { FREE_AGENT, seasonLabel } from './types';
import { aiBids, expireContracts, payInstallments, scoutingTick, wageDemand } from './transfers';
import { defaultTraining, developStep, effects, trainingWeek, groupAverages, positionTrainingWeek } from './training';
import { cupGate, dailyDebtFinance, dailyFinancialDistress, dailyOperatingFinance, emptyLedger, financeWeek, seasonFinances } from './finance';
import {
  advanceCups, buildComps, clubsInLeague, compInfo, cupResult, currentSlot, leagueDef, leagueTableOf, makeCalendar,
  promotionsAndRelegations, qualifiers, resetLeagueCache, setupSplit, isLeague, APERTURA, CLAUSURA, setupPlayoffs, setupSeason, winnerOf, type TableRow, withThe } from './competitions';
import { buildWorld, type WorldDef } from './worlddef';
import { resolvePressingPlan } from './pressing-traps';
import { orderedBench, repairTacticXi, MAX_TACTIC_BENCH } from './tactic-selection';
import { forEachPlayer, noteJoined, removePlayer, squadOf, withSquadIndex } from './index';
import { builtinWorld } from './builtin';
import { quickFor } from './prefs';

export type { TableRow };

export interface NewGameOpts { experimentalIndependentRollover?: boolean; seed: number; userClubId: string; managerName: string; currency: Currency; year?: number; world?: WorldDef; source?: 'builtin' | 'real' | 'import'; style?: import('./style').ManagerStyle; scenario?: import('./scenarios').ScenarioId }

export function newGame(opts: NewGameOpts): GameState {
  const def = opts.world ?? builtinWorld();
  const year = opts.year ?? def.startYear ?? 2026;
  const rng = createRng(opts.seed);
  const userCountry = def.clubs.find((c) => c.id === opts.userClubId)?.country ?? def.countries[0].id;
  const { clubs, players, nextId } = buildWorld(def, rng, year, userCountry);
  const state: GameState = {
    version: 3, seed: opts.seed, rngState: rng.state(), year, matchday: 1, userClubId: opts.userClubId, managerName: opts.managerName, currency: opts.currency,
    clubs, players, fixtures: [], calendar: [], leagueWeeks: 38, comps: {}, cups: {}, groups: {}, qualified: {},
    world: { name: def.name, source: opts.source ?? (opts.world ? 'import' : 'builtin'), userCountry, countries: def.countries, leagues: def.leagues, cups: def.cups, continental: structuredClone(def.continental) /* its places change with the country rankings */, rivalries: (def.rivalries ?? []).filter((r) => def.clubs.some((c) => c.id === r.a) && def.clubs.some((c) => c.id === r.b)), ...(def.referees?.length ? { referees: def.referees } : {}) },
    inbox: [], history: {}, trophies: {}, lineup: [], formation: '4-3-3', nextId, autoRotate: true,
    manager: { since: year, w: 0, d: 0, l: 0, trophies: [] },
    knowledge: {}, scouting: [], shortlist: [], transferListed: [], bids: [], negotiations: {}, installments: [],
    training: defaultTraining(), ledger: emptyLedger(),
  };
  initializeInheritedDebt(state);
  for (const c of Object.values(state.clubs)) if (c.inheritedDebt) {
    c.transferBudget = Math.max(0, Math.min(c.transferBudget, c.balance - 8 * inheritedDebtWeekly(c)));
  }
  state.qualified = qualifiers(state, true, def.firstQualified);
  ensureCoefficients(state);
  buildComps(state);
  if (opts.experimentalIndependentRollover) {
    state.experimentalIndependentRollover = true;
    state.independentDomesticSeasons = Object.fromEntries(state.world.leagues.map(l => [l.id, { year }]));
    state.independentContinentalSeasons = Object.fromEntries(Object.values(state.comps).filter(c => c.kind === 'continental').map(c => [c.id, { year }]));
    state.calendar = makeCalendar(state, year, { experimentalDomestic: true });
    // A rolling world cannot start after another country's opening fixture.
    // Begin at the earliest primary window or scheduled competition date.
    const openings = state.world.leagues.map(l => primaryRegistrationWindow(l.country, year).from);
    state.today = [...openings, ...state.calendar.slice(0, 1).map(slot => slot.date)].sort()[0];
  } else {
    state.calendar = makeCalendar(state, year);
    state.today = windowsFor(clubs[opts.userClubId].country, year).find(w => w.name === 'Summer')?.from ?? state.calendar[0]?.date;
  }
  setupSeason(state, rng);
  resolveRoundConflicts(state);
  state.rngState = rng.state();
  state.lineup = pickLineup(squadOf(state, opts.userClubId));
  career(state);
  setGoals(state);
  initStaff(state, rng);
  managers(state);
  ensureFamiliarity(state);
  withSquadIndex(state, () => { makePredictions(state); const pv = previewMessage(state); if (pv) addMessage(state, { category: 'media', from: 'Season preview', ...pv }); });
  if (opts.style) state.managerStyle = opts.style;
  profileOf(state); // starting attributes follow the style
  startGuide(state);
  if (opts.scenario) applyScenario(state, opts.scenario);
  makeFriendlyOffers(state, rng);
  for (const p of Object.values(players)) p.caStart = p.ability;
  state.ledger.balanceHistory.push(clubs[opts.userClubId].balance);
  const club = clubs[opts.userClubId];
  const target = boardTarget(state, opts.userClubId);
  const cont = Object.values(state.comps).filter((c) => c.kind === 'continental' && (state.qualified[c.id] ?? []).includes(club.id));
  addMessage(state, { category: 'board', from: 'The board', role: club.name, subject: `Welcome to ${club.name}`, body: [
    `Welcome, ${opts.managerName}. The board is delighted to have you at ${club.stadium}.`,
    `We play in ${withThe(leagueName(state, club.league))}. Our expectation this season: ${target.text}.`,
    `Your transfer budget is ${Math.round(club.transferBudget / 1e5) / 10}M.`,
    ...cont.map((c) => `We are in ${withThe(c.name)} this season.`),
  ] });
  tagNamesakes(state);
  recordValuations(state);
  return state;
}

/** Adds a second manager (hot-seat) at another club, starting fresh there: their own inbox, staff, tactics and board. */
export function addManager(state: GameState, clubId: string, managerName: string, style?: import('./style').ManagerStyle) {
  const fresh: ManagerCtx = { userClubId: clubId, managerName, inbox: [], lineup: pickLineup(squadOf(state, clubId)), formation: '4-3-3', autoRotate: true,
    manager: { since: state.year, w: 0, d: 0, l: 0, trophies: [] }, knowledge: {}, scouting: [], shortlist: [], transferListed: [], bids: [], negotiations: {},
    training: defaultTraining(), ledger: emptyLedger() };
  addSecondManager(state, clubId, managerName, fresh);
  userTakesOver(state, '', clubId); // the club's computer manager moves on
  state.bids = state.bids.filter((b) => state.players[b.playerId]?.clubId !== clubId); // no computer bids left open for their players
  asClub(state, clubId, () => {
    const rng = createRng((state.rngState ^ 0x2d2d) >>> 0);
    career(state);
    initStaff(state, rng);
    ensureFamiliarity(state);
    setGoals(state);
    if (style) state.managerStyle = style;
    profileOf(state);
    startGuide(state);
    if (!currentSlot(state)?.week) makeFriendlyOffers(state, rng);
    const club = state.clubs[clubId];
    state.ledger.balanceHistory.push(club.balance);
    const target = boardTarget(state, clubId);
    addMessage(state, { category: 'board', from: 'The board', role: club.name, subject: `Welcome to ${club.name}`, body: [
      `Welcome, ${managerName}. The board is delighted to have you at ${club.stadium}.`,
      `We play in ${withThe(leagueName(state, club.league))}. Our expectation this season: ${target.text}.`,
      `Your transfer budget is ${Math.round(club.transferBudget / 1e5) / 10}M.`] });
  });
}

export const leagueName = (state: GameState, id?: string) => leagueDef(state, id)?.name ?? 'no league';

export { squadOf };
export function firstTeam(state: GameState, clubId: string) { return squadOf(state, clubId).filter((p) => p.squad === 'First team'); }

/** The board's target for a club this season; for you, any promise from your interview if it's tougher. */
export function boardTarget(state: GameState, clubId: string): { pos: number; text: string } {
  const base = baseTarget(state, clubId);
  const pr = state.career?.promise;
  if (clubId === state.userClubId && pr && pr.clubId === clubId && pr.season === state.year && pr.pos < base.pos) return { pos: pr.pos, text: pr.text };
  return base;
}

/** The board's usual target, by the club's size in its league. */
export function baseTarget(state: GameState, clubId: string) {
  const club = state.clubs[clubId];
  const l = leagueDef(state, club.league);
  if (!l) return { pos: 99, text: 'do well in cup competitions' };
  const ids = clubsInLeague(state, l.id);
  const n = ids.length;
  const rank = ids.map((id) => state.clubs[id]).sort((a, b) => b.reputation - a.reputation).findIndex((c) => c.id === clubId) + 1;
  const safe = n - l.relegate;
  if (l.tier === 1) {
    const places = state.world.continental.filter((k) => k.rank === 1).reduce((a, k) => a + (k.places[l.country] ?? 0), 0);
    if (rank <= 2) return { pos: 2, text: 'a top-two finish and a title challenge' };
    if (places && rank <= places) return { pos: places, text: `a top-${places} finish and Champions-level continental football` };
    if (rank <= Math.ceil(n / 2)) return { pos: Math.ceil(n / 2), text: 'a top-half finish' };
    return l.relegate ? { pos: safe, text: `avoid relegation (finish ${ordinal(safe)} or higher)` } : { pos: n - 2, text: 'stay clear of the bottom two' };
  }
  if (rank <= l.promote) return { pos: l.promote, text: `promotion (a top-${l.promote} finish)` };
  if (l.playoff && rank <= l.playoff[1]) return { pos: l.playoff[1], text: `a play-off place (top ${l.playoff[1]})` };
  return l.relegate ? { pos: safe, text: `avoid relegation (finish ${ordinal(safe)} or higher)` } : { pos: Math.ceil(n * 0.75), text: 'build for the future' };
}

function addMessage(state: GameState, m: Omit<InboxMessage, 'id' | 'date' | 'unread'> & { date?: string }) {
  if (!keepMessage(state, m)) return;
  const date = m.date ?? currentDate(state);
  state.inbox.unshift({ ...m, id: `m${state.nextId++}`, date, unread: true });
  if (state.inbox.length > 80) state.inbox.length = 80;
}

export function currentDate(state: GameState) {
  return formatDate(today(state));
}

/** An ISO date moved by a number of days. */
export const addDays = (iso: string, n: number) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/** Today's date in the game. */
export function today(state: GameState) {
  return state.today ?? state.calendar[Math.min(state.matchday, state.calendar.length) - 1]?.date ?? '';
}
/** Whether today has fixtures still to play. */
export const fixturesToday = (state: GameState) => { const slot = state.calendar[state.matchday - 1]; return !!slot && slot.date <= today(state); };
/** Your fixture today, if you have one. */
export function todaysFixture(state: GameState) { return fixturesToday(state) ? userFixture(state) : undefined; }
/** Moves the game on by one day: today's fixtures (yours included, simulated) are played first. */
export function advanceDay(state: GameState) {
  if (state.career?.sacked) return;
  if (hasIndependentLiveCalendar(state) && state.independentDailyProgress) {
    withSquadIndex(state, () => newDay(state));
    return;
  }
  if (hasIndependentLiveCalendar(state) && seasonOver(state)) installIndependentRollovers(state);
  if (seasonOver(state)) return;
  forEachHuman(state, () => { if (state.deadline && !state.deadline.done && state.deadline.date === today(state)) finishDeadline(state); }); // moving on shuts the window
  if (fixturesToday(state)) playMatchday(state);
  else { state.today = addDays(today(state), 1); installIndependentRollovers(state); withSquadIndex(state, () => newDay(state)); }
}
/** Days until your next fixture (0 if it's today). */
export function daysToNextMatch(state: GameState) {
  const f = nextUserFixture(state);
  const d = f ? state.calendar[f.matchday - 1]?.date : undefined;
  if (!d) return undefined;
  return Math.round((Date.parse(d) - Date.parse(today(state))) / 86_400_000);
}

export const totalMatchdays = (state: GameState) => state.calendar.length;
export const seasonOver = (state: GameState) => state.matchday > totalMatchdays(state);
const involves = (f: Fixture, id: string) => f.homeId === id || f.awayId === id;

export function userFixture(state: GameState, matchday = state.matchday) {
  return state.fixtures.find((f) => f.matchday === matchday && involves(f, state.userClubId));
}
/** Next fixture for the user's club from the current slot on. */
export function nextUserFixture(state: GameState) {
  return state.fixtures.filter((f) => !f.result && f.matchday >= state.matchday && involves(f, state.userClubId)).sort((a, b) => a.matchday - b.matchday)[0];
}
export const compName = (state: GameState, c: CompId) => compInfo(state, c).name;

/** The user's chosen XI with only unavailable or departed players replaced, slot by slot. This is what gets saved. */
export function repairLineup(state: GameState): string[] {
  const id = state.userClubId;
  const squad = squadOf(state, id);
  if (state.lineup.length !== 11) return pickLineup(squad, state.formation);
  const slots = slotsOf(state.formation);
  const ok = (x: string) => !!state.players[x] && state.players[x].clubId === id && state.players[x].squad === 'First team' && available(state.players[x]);
  const used = new Set(state.lineup.filter(ok));
  return state.lineup.map((pid, i) => {
    if (ok(pid)) return pid;
    const rep = squad.filter((x) => x.squad === 'First team' && available(x) && !used.has(x.id)).sort((a, b) => b.ability * fitFor(b, slots[i]) - a.ability * fitFor(a, slots[i]))[0];
    if (!rep) return pid;
    used.add(rep.id);
    return rep.id;
  });
}

/** The XI for the next match: the repaired lineup, with tired starters rested if rotation is on. Never saved. */
export function userLineup(state: GameState): string[] {
  const id = state.userClubId;
  const squad = squadOf(state, id);
  let ids = repairLineup(state);
  if (state.autoRotate !== false) {
    const slots = slotsOf(state.formation);
    const used = new Set(ids);
    ids = ids.map((pid, i) => {
      const p = state.players[pid];
      if (!p || (p.condition ?? 100) >= 70) return pid;
      const rep = squad.filter((x) => x.squad === 'First team' && available(x) && !used.has(x.id) && (x.condition ?? 100) >= 85)
        .sort((a, b) => b.ability * fitFor(b, slots[i]) - a.ability * fitFor(a, slots[i]))[0];
      if (rep && rep.ability * fitFor(rep, slots[i]) >= p.ability * fitFor(p, slots[i]) * 0.8) { used.delete(pid); used.add(rep.id); return rep.id; }
      return pid;
    });
  }
  return ids;
}

/** Computer-run clubs' elevens and roles, remembered while nothing that decides them has changed: the shape, who
    is available, their ability and (below 85%) their exact fitness (picking is deterministic, so this never changes a result). */
const aiPicks = new WeakMap<GameState, Map<string, { key: number; ids: string[]; roles?: SlotRole[] }>>();
/** A number for each player id (the same id always gets the same number). */
const idNumbers = new Map<string, number>();
const idNumber = (id: string) => { let n = idNumbers.get(id); if (n === undefined) { n = 0; for (let i = 0; i < id.length; i++) n = Math.imul(n ^ id.charCodeAt(i), 16777619); idNumbers.set(id, n); } return n; };
function aiPickKey(state: GameState, clubId: string, formation: Formation, pressure?: number) {
  // a 32-bit hash of the same facts (building a long string for every club before every match was costly)
  let h = 2166136261;
  const mix = (n: number) => { h = Math.imul(h ^ n, 16777619); };
  for (let i = 0; i < formation.length; i++) mix(formation.charCodeAt(i));
  if (pressure !== undefined) mix(pressure + 100);
  for (const p of squadOf(state, clubId)) if (p.squad === 'First team' && available(p)) {
    mix(idNumber(p.id));
    const c = p.condition ?? 100;
    mix(p.ability); mix(c >= 85 ? -1 : c); mix(-7);
    if (pressure !== undefined) { mix(Math.round(p.trainingFatigue ?? 0)); mix(Math.round(c)); }
  }
  return h >>> 0;
}
function aiPick(state: GameState, clubId: string, formation: Formation, fixture?: Fixture) {
  let m = aiPicks.get(state);
  if (!m) { m = new Map(); aiPicks.set(state, m); }
  const pressure = fixture && hasIndependentLiveCalendar(state) && !isHuman(state, clubId) ? aiRotationPressure(state, clubId, fixture) : undefined;
  const key = aiPickKey(state, clubId, formation, pressure);
  let v = m.get(clubId);
  if (!v || v.key !== key) { v = { key, ids: pickLineup(squadOf(state, clubId), formation, pressure === undefined ? undefined : p => aiSelectionFactor(p, pressure)) }; m.set(clubId, v); }
  return v;
}
function xiFor(state: GameState, clubId: string, formation: Formation = '4-3-3', fixture?: Fixture): Player[] {
  if (clubId === state.userClubId) return userLineup(state).map((id) => state.players[id]);
  return aiPick(state, clubId, formation, fixture).ids.map((id) => state.players[id]);
}
/** Roles for the eleven xiFor just picked (its cache entry is fresh, so no need to check the key again). */
function aiRoles(state: GameState, clubId: string, formation: Formation, xi: Player[]) {
  const v = aiPicks.get(state)?.get(clubId);
  if (!v || v.ids.length !== xi.length || v.ids.some((id, i) => id !== xi[i]?.id)) return bestRoles(formation, xi);
  return (v.roles ??= bestRoles(formation, xi));
}

/** A side's shape for a match: yours from the Tactics screen, a computer-run club's from its manager. */
export function sideShape(state: GameState, clubId: string) {
  if (clubId === state.userClubId) return { formation: state.formation, roles: fixRoles(state.formation, state.roles) };
  return { formation: aiFormation(state, clubId), roles: undefined as SlotRole[] | undefined };
}

function benchFor(state: GameState, clubId: string, xi: Player[], fixture?: Fixture, formation: Formation = '4-3-3') {
  if(clubId===state.userClubId){
    const ids=xi.map(p=>p.id);
    const ranked=orderedBench(squadOf(state,clubId),ids,preferredBenchIds(state));
    // Filter before imposing the bench limit, so a suspended/unregistered preference cannot
    // block a legal replacement. Rotation may have promoted one of the preferred players.
    return (fixture?eligibleBench(state,clubId,fixture.comp,ids,ranked):ranked).slice(0,MAX_TACTIC_BENCH);
  }
  if (fixture && hasIndependentLiveCalendar(state) && !isHuman(state, clubId)) {
    const ids = xi.map(p => p.id);
    return pickAIBench(firstTeam(state, clubId), xi, formation, aiRotationPressure(state, clubId, fixture), 9, bench => eligibleBench(state, clubId, fixture.comp, ids, bench).length === bench.length);
  }
  const ids = new Set(xi.map((p) => p.id));
  return firstTeam(state, clubId).filter((p) => !ids.has(p.id) && available(p)).sort((a, b) => b.ability - a.ability).slice(0, 9);
}

/** Inbox news of sackings and appointments, for clubs in your league and the biggest clubs. */
function managerNews(state: GameState, sacked: string[], appointed: Array<{ clubId: string; from?: string; mgr: { name: string; nation: string; rep: number; formerPlayer?: string; spells?: unknown[] } }>) {
  const us = state.clubs[state.userClubId];
  const near = (id: string) => state.clubs[id] && (state.clubs[id].league === us.league || state.clubs[id].reputation >= 82);
  for (const id of sacked.filter(near)) addMessage(state, { category: 'media', from: 'Football news', subject: `${state.clubs[id].name} sack their manager`, body: [
    `${state.clubs[id].name} have parted company with their manager after a poor run. The job is open: apply on the Career screen if you want it.`] });
  for (const { clubId, mgr, from } of appointed.filter((x) => near(x.clubId) || (x.from && near(x.from)))) addMessage(state, { category: 'media', from: 'Football news', subject: `${mgr.name} takes over at ${state.clubs[clubId].name}`, body: [
    from ? `${state.clubs[clubId].name} have lured ${mgr.name} (${nationName(mgr.nation)}) away from ${state.clubs[from]?.name}, who are now looking for a manager.`
      : mgr.formerPlayer && (mgr.spells?.length ?? 0) <= 1 ? `${state.clubs[clubId].name} have handed ${mgr.name}, the former ${mgr.formerPlayer} player, his first job in management.` : `${state.clubs[clubId].name} have appointed ${mgr.name} (${nationName(mgr.nation)}) as their new manager.`] });
}

/** The rumour mill: the hottest links, those in your league, and any about your players. */
function rumourNews(state: GameState, list: import('./market').Rumour[], window: 'Summer' | 'January') {
  if (!list.length) return;
  const us = state.clubs[state.userClubId];
  const ours = list.filter((r) => r.fromId === us.id);
  const near = list.filter((r) => r.fromId !== us.id && (state.clubs[r.toId]?.league === us.league || state.clubs[r.fromId]?.league === us.league));
  const hot = list.filter((r) => !ours.includes(r) && !near.includes(r)).sort((a, b) => b.heat - a.heat).slice(0, 5);
  const line = (r: import('./market').Rumour) => `${r.name} (${state.clubs[r.fromId]?.name}) to ${state.clubs[r.toId]?.name}${r.heat === 3 ? ': close to a deal' : r.heat === 2 ? ': talks under way' : ': early interest'}.`;
  addMessage(state, { category: 'transfers', from: 'Transfer rumours', subject: ours.length ? `${state.clubs[ours[0].toId]?.name} want ${ours[0].name}` : `Rumour mill: ${list.length} names linked before the ${window === 'January' ? 'January' : 'summer'} window`, body: [
    ...ours.map((r) => `${line(r)} Expect a bid when the window opens.`), ...near.map(line), ...hot.map(line),
    'All the rumours are under Transfer news on the Transfers screen.'] });
}

/** After a window: the biggest deals, and those in your league. */
function marketNews(state: GameState, window: 'Summer' | 'January', ids: string[]) {
  const deals = (state.records?.deals ?? []).filter((d) => d.playerId && ids.includes(d.playerId));
  if (!deals.length) return;
  const us = state.clubs[state.userClubId];
  const inLeague = deals.filter((d) => state.clubs[d.toId!]?.league === us.league || state.clubs[d.fromId!]?.league === us.league);
  const top = deals.slice().sort((a, b) => b.fee - a.fee).slice(0, 5);
  const m = (n: number) => `${Math.round(n / 1e5) / 10}M`;
  const line = (d: (typeof deals)[number]) => `${d.name}: ${d.from} to ${d.to}, ${m(d.fee)}${d.rumoured ? ' (as rumoured)' : ''}.`;
  addMessage(state, { category: 'transfers', from: 'Transfer news', subject: `${window} window: ${deals.length} deals, led by ${top[0].name} (${m(top[0].fee)})`, body: [
    'Biggest deals:', ...top.map(line), ...(inLeague.length ? ['In our league:', ...inLeague.filter((d) => !top.includes(d)).slice(0, 8).map(line)] : []),
    'See every deal under Transfer news on the Transfers screen.'] });
}

/** Weather and pitch for a fixture (the home club's country and ground; fixed per fixture). */
export function forecast(state: GameState, f: Fixture) {
  const H = state.clubs[f.homeId], date = state.calendar[f.matchday - 1]?.date ?? f.date ?? '';
  return conditionsFor(f.neutral ? state.world.userCountry : H?.country ?? 'eng', date, f.id, f.neutral ? 4 : facilitiesOf(state, f.homeId).training);
}

/** "Never give up": three or more comebacks this season (behind at 75′, not beaten) give a little more threat late on. */
const RESOLVE = 1.02;
export const neverGiveUp = (state: GameState) => state.lateShows?.year === state.year && state.lateShows.n >= 3;
function noteLateShow(state: GameState, f: Fixture) {
  const r = f.result!, si = f.homeId === state.userClubId ? 0 : 1;
  const at75 = [0, 0];
  for (const e of r.events) if ((e.type === 'goal' || e.type === 'penalty' || e.type === 'owngoal') && e.minute <= 75 && e.side) at75[e.side === 'home' ? 0 : 1]++;
  const behind = at75[si] < at75[1 - si];
  const lost = r.winnerId ? r.winnerId !== state.userClubId : r.score[si] < r.score[1 - si];
  if (!behind || lost) return;
  const ls = state.lateShows?.year === state.year ? state.lateShows : { year: state.year, n: 0 };
  ls.n++;
  state.lateShows = ls;
  if (ls.n === 3) addMessage(state, { category: 'training', from: 'Assistant manager', role: 'Dressing room', subject: 'The squad never gives up', body: ['Three comebacks this season from behind at 75 minutes. The players now believe they can turn any game around late on: a little more threat in the last quarter of an hour when behind, for the rest of the season.'] });
}

function setupFor(state: GameState, f: Fixture) {
  const base = setupCore(state, f);
  // a head-to-head between the two managers: the other side is set up from their own tactics and staff
  const other = [f.homeId, f.awayId].find((id) => id !== state.userClubId && isHuman(state, id));
  if (!other) return base;
  const theirs = asClub(state, other, () => setupCore(state, f));
  const key = f.homeId === other ? 'home' : 'away';
  base[key] = { ...theirs[key], user: false }; // played by the engine (substitutions included) when not watched live
  if (key === 'home') base.mods.homeBoost = theirs.mods.homeBoost; else base.mods.awayBoost = theirs.mods.awayBoost;
  if (key === 'home') base.venue = theirs.venue;
  return base;
}
function setupCore(state: GameState, f: Fixture) {
  const te = effects(state.training);
  const uh = f.homeId === state.userClubId, ua = f.awayId === state.userClubId;
  const hs = sideShape(state, f.homeId), aw = sideShape(state, f.awayId);
  // only players registered for this competition (and within any limit on foreign players on the pitch)
  const reg = (id: string, xi: Player[], formation: Formation) => eligibleEleven(state, id, f.comp, xi.map((p) => p.id), formation).map((x) => state.players[x]);
  const hx = reg(f.homeId, xiFor(state, f.homeId, hs.formation, f), hs.formation), ax = reg(f.awayId, xiFor(state, f.awayId, aw.formation, f), aw.formation);
  const hr = hs.roles ?? aiRoles(state, f.homeId, hs.formation, hx), ar = aw.roles ?? aiRoles(state, f.awayId, aw.formation, ax);
  const H = state.clubs[f.homeId], A = state.clubs[f.awayId];
  const tilt = { ...styleTilt(state), talk: talkMultiplier(state) * motivationFactor(state) };
  const sharp = sharpness(state, state.calendar[f.matchday - 1]?.week ?? 0) * inHouseEdge(state, state.calendar[f.matchday - 1]?.date);
  const derby = derbyName(state, f.homeId, f.awayId);
  // following the assistant's suggested formation gives a small edge
  const prep = (uh || ua) && f.comp !== 'friendly' ? prepFor(state, f) : { boost: 1, marked: undefined };
  const targetInstructions=state.matchPrep?.fixtureId===f.id&&state.matchPrep.oppositionInstructions!==undefined?fixtureOppositionInstructions(state,f):undefined;
  const pressingOverride = f.comp !== 'friendly' && state.matchPrep?.fixtureId === f.id ? state.matchPrep.pressingPlan : undefined;
  const pressingBase=activePressingPolicy(state);
  const pressingPlan=resolvePressingPlan(pressingBase,pressingOverride);
  const plan = prep.boost * (uh ? atmosphereLift(state, f) : 1);
  // how well the squad knows the tactic (computer-run sides play theirs every week)
  const fam = uh || ua ? familiarityFactor(familiarity(state)) * lineupKnowledgeFactor(uh ? hx : ax, activeShapes(state)) * atmosphereFactor(atmosphere(state)) * crisisEffects(state).matchFactor : 1, aiFam = familiarityFactor(90);
  const conditions = forecast(state, f);
  const mods: MatchMods = { conditions, derby, homeBoost: uh ? te.matchBoost * sharp * plan * fam : managerBoost(state, f.homeId) * aiFam * rivalEdge(state, f, f.homeId), awayBoost: ua ? te.matchBoost * sharp * plan * fam : managerBoost(state, f.awayId) * aiFam * rivalEdge(state, f, f.awayId), homeInjury: uh ? te.injury : 1, awayInjury: ua ? te.injury : 1, neutral: f.neutral, knockout: f.ko, referee: refereeFor(state, f) };
  if (state.experimentalIndependentRollover) {
    const date = Date.parse(f.date) + (f.tv?.shift ?? 0) * 86_400_000;
    if (Number.isFinite(date)) {
      const playedOn = new Date(date).toISOString().slice(0, 10);
      mods.homeBoost = (mods.homeBoost ?? 1) * adaptationMatchFactor(hx, playedOn) * communicationMatchFactor(hx, workingLanguage(H));
      mods.awayBoost = (mods.awayBoost ?? 1) * adaptationMatchFactor(ax, playedOn) * communicationMatchFactor(ax, workingLanguage(A));
    }
  }
  return {
    home: { xi: hx, bench: eligibleBench(state, f.homeId, f.comp, hx.map((p) => p.id), benchFor(state, f.homeId, hx, f, hs.formation)), formation: hs.formation, roles: hr, name: H.name, user: uh, ...(!uh && !isHuman(state, f.homeId) ? { managerKey: managerOf(state, f.homeId)?.id ?? f.homeId } : {}), ...(uh && neverGiveUp(state) ? { resolve: RESOLVE } : {}), captain: armbandFor(state, f.homeId, hx.map((p) => p.id)), ...(ua && prep.marked && !targetInstructions ? { marked: prep.marked } : {}), ...(ua&&targetInstructions?{instrOn:targetInstructions}:{}), ...(uh ? { pressingPlan, pressingBase, movementPolicy:activeMovementPolicy(state), automation:activeAutomation(state), pressingOverride:!!pressingOverride, tilt, takers: takersOf(state), instr: withDefaults(state.instructions), defFormation: state.defFormation, attFormation: state.attFormation, ...activePhaseRoles(state), ...(state.routines ? { routines: { ...state.routines, familiarity: state.routines.familiarity?.clubId === state.userClubId ? state.routines.familiarity : undefined } } : {}) } : {}) },
    away: { xi: ax, bench: eligibleBench(state, f.awayId, f.comp, ax.map((p) => p.id), benchFor(state, f.awayId, ax, f, aw.formation)), formation: aw.formation, roles: ar, name: A.name, user: ua, ...(!ua && !isHuman(state, f.awayId) ? { managerKey: managerOf(state, f.awayId)?.id ?? f.awayId } : {}), ...(ua && neverGiveUp(state) ? { resolve: RESOLVE } : {}), captain: armbandFor(state, f.awayId, ax.map((p) => p.id)), ...(uh && prep.marked && !targetInstructions ? { marked: prep.marked } : {}), ...(uh&&targetInstructions?{instrOn:targetInstructions}:{}), ...(ua ? { pressingPlan, pressingBase, movementPolicy:activeMovementPolicy(state), automation:activeAutomation(state), pressingOverride:!!pressingOverride, tilt, takers: takersOf(state), instr: withDefaults(state.instructions), defFormation: state.defFormation, attFormation: state.attFormation, ...activePhaseRoles(state), ...(state.routines ? { routines: { ...state.routines, familiarity: state.routines.familiarity?.clubId === state.userClubId ? state.routines.familiarity : undefined } } : {}) } : {}) },
    venue: (uh && stadiumName(state)) || H.stadium, mods,
  };
}

/** The user's match in the current slot, ready to be played live (does not change the game state). */
export function startUserMatch(state: GameState): LiveMatch | undefined {
  const f = userFixture(state);
  if (!f) return undefined;
  const s = setupFor(state, f);
  return createLive((state.rngState ^ (state.matchday * 7919) ^ 0x5bd1e995) >>> 0, s.home, s.away, s.venue, s.mods);
}

/** Condition regained per day off: natural fitness helps, age and hard training slow it. */
export function recoveryPerDay(state: GameState, p: Player) {
  return recoveryOf(p, p.clubId === state.userClubId ? recoveryExtra(state) : 0);
}
/** Your club's training intensity and fitness coach, in condition points per day. */
const recoveryExtra = (state: GameState) => (state.training.intensity === 'high' ? -1.2 : state.training.intensity === 'low' ? 1.2 : 0) + recoveryBonus(state);


/** Keeps full match detail only for the user's games so saves stay small. */
function slim(f: Fixture) {
  if (!f.result) return;
  f.result = { ...(f.result.scoreStates?{scoreStates:f.result.scoreStates}:{}), tacticalSnapshot:f.result.tacticalSnapshot, score: f.result.score, pens: f.result.pens, winnerId: f.result.winnerId, events: f.result.events.filter((e) => e.type === 'goal' || e.type === 'penalty' || e.type === 'red' || e.type === 'owngoal').map((e) => ({ ...e, text: '' })),
    stats: f.result.stats, ratings: { home: [], away: [] } };
}

/** Plays every fixture in the current calendar slot. Returns the user's fixture (with result), if any. */
/** Plays every fixture in the current calendar slot. Pass the user's live match to use its result (with their substitutions). */
export function playMatchday(state: GameState, live?: { fixtureId: string; lm: LiveMatch }): Fixture | undefined {
  if (state.career?.sacked) return undefined;
  if (hasIndependentLiveCalendar(state) && state.independentDailyProgress) {
    withSquadIndex(state, () => newDay(state));
    return undefined;
  }
  if (!live && hasIndependentLiveCalendar(state) && seasonOver(state)) installIndependentRollovers(state);
  if (seasonOver(state)) return undefined;
  // Direct matchday simulation must not skip intervening daily events in
  // rolling careers. Re-read the next slot after every day: a rollover
  // can replace the calendar while the manager is waiting.
  if (hasIndependentLiveCalendar(state)) {
    while (!seasonOver(state) && !fixturesToday(state)) {
      if (live || state.career?.sacked) return undefined;
      const before = today(state);
      advanceDay(state);
      if (today(state) <= before) return undefined;
    }
    if (seasonOver(state) || state.career?.sacked) return undefined;
  }
  const date = state.calendar[state.matchday - 1]?.date;
  if(date) staffContractNews(state,date);
  const f = withSquadIndex(state, () => {
    const r = playSlot(state, live);
    // the day is over: tomorrow is next
    if (date) state.today = addDays(date, 1);
    return r;
  });
  installIndependentRollovers(state);
  if (date) withSquadIndex(state, () => newDay(state));
  return f;
}

function playSlot(state: GameState, live?: { fixtureId: string; lm: LiveMatch }): Fixture | undefined {
  const rng = createRng(state.rngState ^ (state.matchday * 7919));
  const md = state.matchday;
  const slot = currentSlot(state);
  const leagueIds = new Set(slot.entries.filter((e) => compInfo(state, e.comp).kind === 'league').map((e) => e.comp));
  const leagueWeek = leagueIds.size > 0;
  const homeIds = new Set<string>();
  const derbyHomes = new Set<string>();
  const positions: Record<string, number> = {};
  // league positions before kick-off (for gate money): only needed in a league week, for the leagues playing
  if (leagueWeek) for (const l of state.world.leagues) if (leagueIds.has(l.id)) leagueTableOf(state, l.id).forEach((r, i) => { positions[r.clubId] = i + 1; });
  // a manager's side of a match: before kick-off (the eleven they picked), and afterwards (news, fans, rivals...)
  const userBefore = (f: Fixture) => { state.lineup = repairLineup(state); if(state.tactics)snapshotTacticSelection(state); learnFromMatch(state); if (state.matchPrep?.fixtureId === f.id) delete state.matchPrep; };
  const userAfter = (f: Fixture) => {
    const result = f.result!, uh = f.homeId === state.userClubId;
    learnAppearanceShapes(state.players, uh ? result.ratings.home : result.ratings.away, state.userClubId, activeShapes(state));
    learnPartnerships(state.players, uh ? result.ratings.home : result.ratings.away, state.userClubId);
    if (f.comp !== 'friendly' && state.clauses?.length) payAddOns(state, uh ? result.ratings.home : result.ratings.away);
    for (const p of relapses(state, (uh ? result.ratings.home : result.ratings.away).filter((x) => x.minutes > 0).map((x) => x.playerId)))
      addMessage(state, { category: 'medical', from: 'Medical team', role: 'Head physio', playerId: p.id, subject: `${pName(p)} has broken down again`, body: [`${pName(p)} came back early and the injury has flared up: ${p.injury?.type.toLowerCase()}. He's out for ${injuryDurationText(state, p)}, longer than the first time.`] });
    if (f.comp === 'friendly') return;
    learnMatchRoutines(state,result,uh?0:1);
    const mine = uh ? result.ratings.home : result.ratings.away;
    const won = result.winnerId ? result.winnerId === state.userClubId : uh ? result.score[0] > result.score[1] : result.score[1] > result.score[0];
    managerExperience(state, won, mine.filter((x) => x.minutes > 0 && (state.players[x.playerId]?.age ?? 99) <= 21).length, mine.filter((x) => x.card).length);
    noteLateShow(state, f);
    const rv = afterRivalMatch(state, f); if (rv) { addMessage(state, { category: 'media', from: 'Football news', subject: rv.subject, body: rv.body }); if (rv.touchline) result.events.push({ minute: 90, order: (result.events[result.events.length - 1]?.order ?? 0) + 1, type: 'whistle', text: rv.touchline }); }
    for (const m of fansAfterMatch(state, f, derbyName(state, f.homeId, f.awayId), standingOf(state))) addMessage(state, { category: 'media', from: 'Supporters', ...m });
  };
  for (const f of state.fixtures.filter((x) => x.matchday === md && !x.result)) {
    // the people in this match: it's played with the first of them swapped in; the other (a head-to-head) follows
    const people = [f.homeId, f.awayId].filter((id) => isHuman(state, id)).sort((a, b) => (a === state.userClubId ? -1 : b === state.userClubId ? 1 : 0));
    asClub(state, people[0] ?? state.userClubId, () => {
    const uh = f.homeId === state.userClubId, ua = f.awayId === state.userClubId;
    let result: MatchResult, conditions: Record<string, number>;
    if (!people.length && quickFor(state, compInfo(state, f.comp))) {
      // a match in a league you don't follow: the quick model (no live match to set up)
      const side = (id: string) => { const sh = sideShape(state, id), xi = eligibleEleven(state, id, f.comp, xiFor(state, id, sh.formation, f).map((p) => p.id), sh.formation).map((x) => state.players[x]); return { id, xi, bench: eligibleBench(state, id, f.comp, xi.map((p) => p.id), benchFor(state, id, xi, f, sh.formation)), formation: sh.formation, boost: managerBoost(state, id) }; };
      ({ result, conditions } = quickResult(createRng(rng.int(0, 2 ** 31 - 1)), side(f.homeId), side(f.awayId), { neutral: f.neutral, knockout: f.ko, derby: !!derbyName(state, f.homeId, f.awayId), weather: effectOf(forecast(state, f)), strict: refereeFor(state, f)?.strictness }));
    } else {
      let lm: LiveMatch;
      const watched = live && live.fixtureId === f.id ? live.lm : state.pendingLive?.[f.id];
      if (watched) lm = structuredClone(watched);
      else { const st = setupFor(state, f); lm = createLive(rng.int(0, 2 ** 31 - 1), st.home, st.away, st.venue, st.mods); if (!people.length) lm.step = AI_STEP; }
      if (uh || ua) userBefore(f);
      if (people[1]) asClub(state, people[1], () => userBefore(f));
      runToEnd(lm);
      ({ result, conditions } = toResult(lm, f.homeId, f.awayId));
    }
    f.result = result;
    if (f.ko) result.winnerId = winnerOf(f);
    for (const [id, c] of Object.entries(conditions)) if (state.players[id]) state.players[id].condition = c;
    applyResult(state, f, rng);
    const tribute=settleTestimonial(state,f);
    if(tribute && isHuman(state,f.homeId)) asClub(state,f.homeId,()=>{
      const fans=fansOf(state); fans.mood=Math.min(100,fans.mood+2);
      fans.notes=[`Supporters celebrate ${tribute.name}'s testimonial.`,...fans.notes].slice(0,6);
      addMessage(state,{category:'media',from:'Club media',playerId:tribute.playerId,subject:'Testimonial played',
        body:[`The testimonial for ${tribute.name} finished ${result.score[0]}–${result.score[1]}.`,'Supporters celebrated the retired player. The match does not count towards competitive records.'],
        link:{screen:'player',id:tribute.playerId,label:'Retired player profile'}});
    });
    if (f.comp !== 'friendly') afterDerby(state, f);
    if (uh || ua) userAfter(f);
    if (people[1]) asClub(state, people[1], () => userAfter(f));
    if (derbyName(state, f.homeId, f.awayId)) derbyHomes.add(f.homeId);
    if (compInfo(state, f.comp).kind === 'league') homeIds.add(f.homeId); else if (f.comp !== 'friendly') cupGate(state, f);
    if (!people.length) slim(f);
    });
  }
  if (state.pendingLive) delete state.pendingLive;
  const days = state.calendar[md] ? Math.round((Date.parse(state.calendar[md].date) - Date.parse(slot.date)) / 86400000) : 30;
  const myExtra = recoveryExtra(state);
  const late: Record<string, number> = {}; // clubs whose game was moved to Sunday or Monday by TV
  for (const f of state.fixtures) if (f.matchday === md && f.tv?.shift) { late[f.homeId] = f.tv.shift; late[f.awayId] = f.tv.shift; }
  forEachPlayer(state, (p) => {
    if (!hasIndependentLiveCalendar(state) && p.injuredFor > 0) { p.injuredFor--; if (!p.injuredFor && p.injury && !p.injury.rushed) delete p.injury; }
    if (p.suspendedFor > 0) p.suspendedFor--;
    if (!hasIndependentLiveCalendar(state) && p.condition !== undefined && p.condition < 100) p.condition = Math.min(100, Math.round(p.condition + Math.max(0, days - (late[p.clubId] ?? 0)) * recoveryOf(p, p.clubId === state.userClubId ? myExtra : 0)));
  });
  const fixtureCountBeforeDraws = state.fixtures.length;
  const cupNews = advanceCups(state, rng, slot);
  for (const e of slot.entries) if (isLeague(state, e.comp)) setupSplit(state, e.comp, Number(e.round.replace('Matchday ', '')));
  if (leagueWeek) financeWeek(state, leagueIds, homeIds, positions, derbyHomes, hasIndependentLiveCalendar(state));
  const globalWeek = leagueWeek && claimWeeklySimulation(state, slot.week);
  if (globalWeek) {
    const devTable: Record<string, number[]> = {};
    const specialistTable:Record<string,Record<string,number>>={};
    forEachHuman(state, () => {
    if (leagueIds.has(state.clubs[state.userClubId]?.league ?? '')) noteCourse(state);
    if (!hasIndependentLiveCalendar(state)) for (const p of squadOf(state, state.userClubId)) if (p.morale === 'low' && rng.chance(moraleRecoveryChance(state) + moraleBonus(state))) p.morale = 'ok';
    weeklyMood(state, rng, slot.week);
    for (const m of goalsWeek(state, slot.week)) addMessage(state, { category: 'training', from: 'Assistant manager', role: 'Players\' goals', ...m });
    if (slot.week === Math.round(state.leagueWeeks / 2) && state.clubs[state.userClubId]?.league) {
      const cr = costRatio(state, state.userClubId);
      if (cr.ratio > cr.limit) addMessage(state, { category: 'board', from: 'The board', role: state.clubs[state.userClubId].name, subject: 'Spending rules: we are over the limit', body: [
        `Our squad cost is running at ${Math.round(cr.ratio * 100)}% of income, over the league's limit of ${Math.round(cr.limit * 100)}%.`,
        'It is judged at the end of the season: cut the wage bill or sell before then. See the Finances screen.'] });
    }
    { const news = weeklyDynamics(state, slot.week); if (news.length) addMessage(state, { category: 'media', from: 'Assistant manager', role: 'Dressing room', subject: news.length > 1 ? 'Dressing-room news' : news[0].split(':')[0].replace(/\.$/, '').slice(0, 120), body: [...news, 'See the Dynamics tab on the Squad screen.'] }); }
    { const learned = positionTrainingWeek(state); if (learned.length) addMessage(state, { category: 'training', from: 'Head coach', role: 'Training ground', subject: learned[0].replace(/\.$/, ''), body: learned }); }
    for (const msg of trainingWeek(rng, state, squadOf(state, state.userClubId), hasIndependentLiveCalendar(state))) addMessage(state, { category: 'training', from: 'Head coach', role: 'Training ground', subject: 'Training update', body: [msg] });
    // each manager's training, staff and facilities, by age, for the development step below
    specialistTable[state.userClubId]=specialistDevelopmentFactors(state);
    { const ue = effects(state.training); devTable[state.userClubId] = Array.from({ length: 50 }, (_, age) => ue.development * developmentBoost(state) * trainingFacilityBoost(state) * youthDevelopmentBoost(state, age) * youthCoaching(state, age)); }
    });
    // about five development steps a season, whatever the league length (small steps would round away)
    const every = Math.max(4, Math.round(state.leagueWeeks / 5.5));
    if (!hasIndependentLiveCalendar(state) && slot.week % every === 0) {
      for (const p of Object.values(state.players)) {
        if (p.clubId === FREE_AGENT) continue;
        const mine = devTable[p.clubId];
        const focus = p.clubId === state.userClubId ? state.training.focus[p.id] : mine ? otherCtx(state, p.clubId)?.training?.focus[p.id] : undefined;
        developStep(rng, p, 0.6 / Math.floor(state.leagueWeeks / every), (mine ? mine[Math.min(49, p.age)]*(specialistTable[p.clubId]?.[p.pos]??1) : feederDevelopment(state, p)) * youthPlayFactor(state, p) * medicalTrainingFactor(state,p), focus);
      }
    }
    // a board that has lost all faith acts before the season is out
    if (slot.week % 4 === 0) managerNews(state, midSeasonSackings(state, rng, slot.week, (id) => boardTarget(state, id)), []);
    if (slot.week % 4 === 0) forEachHuman(state, () => {
    if (state.clubs[state.userClubId].league && !state.career?.sacked && midSeasonVerdict(state, boardTarget(state, state.userClubId), slot.week)) {
      const c = career(state);
      const comp = compensation(state);
      c.earnings = (c.earnings ?? 0) + comp;
      c.sacked = true;
      c.offers = makeOffers(state, rng, c.vacancies, 'sacked');
      addMessage(state, { category: 'board', from: 'The board', role: state.clubs[state.userClubId].name, subject: 'You have been sacked', body: [
        `Results have fallen far short of the target (${boardTarget(state, state.userClubId).text}). The board has decided to make a change, effective immediately.`,
        `You receive ${Math.round(comp / 1e5) / 10}M in compensation for the rest of your contract.`,
        `${c.offers.length} club${c.offers.length === 1 ? '' : 's'} would give you a new start. Choose one on the Career screen to carry on.`] });
    }
    });
  }
  // Generate playoffs after the league's own final scheduled round, not a global weekly tick.
  for (const id of leagueIds) {
    if (!state.calendar.slice(md).some(next => next.entries.some(entry => entry.comp === id)) && domesticProgress(state, id).complete) setupPlayoffs(state, id);
  }
  // Check only leagues whose last scheduled round or associated playoff has arrived.
  const affectedLeagues = new Set<string>();
  for (const entry of slot.entries) {
    const comp = state.comps[entry.comp];
    if (comp?.kind === 'league') affectedLeagues.add(comp.id);
    else if ((comp?.kind === 'title' || comp?.kind === 'playoff') && comp.leagueId) affectedLeagues.add(comp.leagueId);
  }
  for (const id of affectedLeagues) {
    if (!state.calendar.slice(md).some(next => next.entries.some(entry => entry.comp === id))) recordDomesticCompletion(state, id);
  }
  // New knockout or split fixtures may introduce future scheduling conflicts.
  if (state.fixtures.length > fixtureCountBeforeDraws) resolveRoundConflicts(state);
  state.rngState = rng.state();
  state.matchday++;
  if (globalWeek) {
    if (!hasIndependentLiveCalendar(state)) payInstallments(state);
    forEachHuman(state, (i) => {
    scoutingTick(state);
    refreshIndependentLegendPool(state);
    aiBids(state, state.rngState ^ (state.matchday * 104729) ^ (i * 0x51ed27));
    { const cc = state.career; if (cc?.contract && !cc.sacked) cc.earnings = (cc.earnings ?? 0) + cc.contract.wage; }
    weeklyFamiliarity(state);
    });
    managerNews(state, [], weeklyAppointments(state, createRng((state.rngState ^ (state.matchday * 0x9e37)) >>> 0)));
    if (slot.week === state.leagueWeeks - 4) { const list = makeRumours(state, createRng((state.rngState ^ 0x72756e) >>> 0), 'Summer'); forEachHuman(state, () => rumourNews(state, list, 'Summer')); }
  }
  let uf: Fixture | undefined, first = true;
  forEachHuman(state, () => {
  const mf = state.fixtures.find((f) => f.matchday === md && involves(f, state.userClubId));
  if (mf?.testimonialFor) { /* settled with the fixture; no pre-season or gate windfall */ }
  else if (mf && mf.comp === 'friendly') {
    const { earned, tour, fans, long, region } = afterFriendly(state, mf);
    const r = mf.result!, home = mf.homeId === state.userClubId;
    addMessage(state, { category: 'match', from: 'Club media', subject: `${mf.round}: ${state.clubs[mf.homeId].name} ${r.score[0]}–${r.score[1]} ${state.clubs[mf.awayId].name}`, body: [
      `${home ? 'A run-out at home' : `On tour against ${state.clubs[mf.homeId].name}`}: the players are sharper for it.`,
      `The club earned ${Math.round(earned / 1e5) / 10}M${tour ? ', and the tour has raised our profile abroad' : ''}.`,
      ...(fans ? [`Fans in ${region}: +${fans}. Fans abroad lift merchandise sales.`] : []),
      ...(long ? ['Long flights: the touring players are tired, and a little short of sharpness for the first two league games.'] : [])] });
  } else if (mf) {
    postMatchMessages(state, mf);
    const pc = postMatchConference(state, mf);
    if (pc && pc.questions.length) {
      state.press = pc;
      addMessage(state, { category: 'media', from: 'Press officer', subject: `Post-match press conference: ${pc.opp}`, body: [`The press want your thoughts after the game against ${pc.opp}: ${pc.questions.length} questions. Answer them, or send your assistant.`], link: { screen: 'press', label: 'Go to the press room' } });
    }
    afterMatch(state, mf);
  }
  for (const line of cupNews) if (line.includes(state.clubs[state.userClubId].name) || line.startsWith('Continental')) addMessage(state, { category: 'media', from: 'Football news', subject: line, body: [line] });
  if (seasonOver(state) && !hasIndependentLiveCalendar(state)) seasonEndMessage(state);
  if (first) { uf = mf; first = false; } // the fixture of the manager whose turn it is
  });
  return uf;
}

function applyResult(state: GameState, f: Fixture, rng: ReturnType<typeof createRng>) {
  const milestoneEvents = recordIndependentPlayerStats(state, f);
  recordDevelopmentAppearances(state, f);
  if (hasIndependentLiveCalendar(state)) forEachHuman(state, () => recordPlayingPromiseAppearances(state, f));
  const r = f.result!;
  const friendly = f.comp === 'friendly';
  if(!friendly&&(state.playerObservations?.active.length||state.hotSeat?.humans.some(h=>h.ctx?.playerObservations?.active.length))){
    forEachHuman(state,()=>{
      for(const report of recordFixtureObservations(state,f))addMessage(state,{category:'scouting',from:report.scoutName,playerId:report.playerId,
        subject:'Player observation report ready',body:['The requested competitive match observations are complete. Review the recorded performances on the Scouting screen.'],link:{screen:'scouting',label:'View observation report'}});
    });
  }
  for (const pr of [...r.ratings.home, ...r.ratings.away]) {
    const p = state.players[pr.playerId];
    if (!p) continue;
    // friendlies don't count: only a knock can carry over
    if (friendly) { if (pr.injured) { p.injuredFor = 1 + rng.int(0, 2); recordInjury(state, p, 'match'); } continue; }
    p.current.apps++; p.current.goals += pr.goals; p.current.assists += pr.assists; p.current.ratingSum += pr.rating;
    if (pr.card === 'yellow') { p.yellowCards++; if (p.yellowCards % 5 === 0) p.suspendedFor = 2; }
    if (pr.card === 'red') p.suspendedFor = 2; // counts down once after this slot → misses 1
    if (pr.injured) { p.injuredFor = Math.max(1, Math.round((1 + rng.int(1, 4) + Math.round(p.hidden.injuryProneness / 8)) * (!hasIndependentLiveCalendar(state) && p.clubId === state.userClubId ? injuryLengthFactor(state) : 1))); recordInjury(state, p, 'match'); }
    if (pr.rating >= 7.5) p.morale = 'high'; else if (pr.rating < 6) p.morale = p.morale === 'high' ? 'ok' : 'low';
  }
  if (friendly) return;
  // clean sheets (goalkeepers who played an hour or more) and the player of the match
  for (const [list, conceded] of [[r.ratings.home, r.score[1]], [r.ratings.away, r.score[0]]] as const) {
    if (conceded) continue;
    for (const pr of list) { const p = state.players[pr.playerId]; if (p && p.pos === 'GK' && pr.minutes >= 60) p.current.cleanSheets = (p.current.cleanSheets ?? 0) + 1; }
  }
  const best = [...r.ratings.home, ...r.ratings.away].filter((x) => x.minutes >= 30).sort((a, b) => b.rating - a.rating)[0];
  if (best && state.players[best.playerId]) { const p = state.players[best.playerId]; p.current.potm = (p.current.potm ?? 0) + 1; }
  for (const playerId of new Set(milestoneEvents.map(m => m.playerId))) {
    const p = state.players[playerId];
    if (!p || !isHuman(state,p.clubId)) continue;
    const events = milestoneEvents.filter(m => m.playerId === playerId && m.clubId === p.clubId);
    asClub(state,p.clubId,() => {
      if (!celebrateCareerMilestones(state,p,events)) return;
      addMessage(state, {category:'media',from:pName(p),playerId:p.id,subject:'Career milestone reached',
        body:[...events.map(m => `${CAREER_METRIC_LABELS[m.metric]}: ${m.target}`), 'The player is pleased to reach a career milestone.'],
        link:{screen:'player',id:p.id,label:'Career milestones'}});
    });
  }
}

function postMatchMessages(state: GameState, f: Fixture) {
  const r = f.result!;
  const userHome = f.homeId === state.userClubId;
  const us = state.clubs[state.userClubId], them = state.clubs[userHome ? f.awayId : f.homeId];
  const gf = userHome ? r.score[0] : r.score[1], ga = userHome ? r.score[1] : r.score[0];
  const won = f.ko ? r.winnerId === us.id : gf > ga;
  const word = f.ko ? (won ? 'win' : 'defeat') : gf > ga ? 'win' : gf < ga ? 'defeat' : 'draw';
  if (gf > ga) state.manager.w++; else if (gf === ga) state.manager.d++; else state.manager.l++;
  const comp = compInfo(state, f.comp);
  const pens = r.pens ? ` (${userHome ? r.pens[0] : r.pens[1]}\u2013${userHome ? r.pens[1] : r.pens[0]} on penalties)` : '';
  let line2: string;
  if (comp.kind === 'league') {
    const t = leagueTableOf(state, f.comp);
    const pos = t.findIndex((r) => r.clubId === us.id) + 1;
    line2 = `They are ${ordinal(pos)} in ${withThe(comp.name)} after ${t[pos - 1]?.p ?? 0} matches.`;
  } else if (f.round === 'Final') line2 = won ? `${us.name} win ${withThe(comp.name)}!` : `Heartbreak in ${withThe(comp.name)} final.`;
  else line2 = won ? `${us.name} are through in ${withThe(comp.name)}.` : `${us.name} are out of ${withThe(comp.name)} (${f.round.toLowerCase()}).`;
  addMessage(state, { category: 'media', from: `${us.name.split(' ')[0]} Gazette`, subject: `${word === 'win' ? 'Fans celebrate' : word === 'draw' ? 'Honours even in' : 'Frustration after'} ${gf}\u2013${ga}${pens} ${word} ${userHome || f.neutral ? 'against' : 'at'} ${them.name}`,
    body: [`${comp.name}, ${f.round}: ${us.name} ${gf > ga ? 'beat' : gf === ga ? 'drew with' : 'lost to'} ${them.name} ${gf}\u2013${ga}${pens}.`, line2, ...(r.events.some((e) => e.text.startsWith('Late drama')) ? ['Decided in the dying minutes.'] : []), ...(refereeFor(state, f) ? [`Referee: ${refereeFor(state, f)!.name}.`] : [])] });
  const mine = userHome ? r.ratings.home : r.ratings.away;
  for (const pr of mine) {
    const p = state.players[pr.playerId];
    if (pr.injured && p.injuredFor > 0) addMessage(state, { category: 'medical', from: 'Medical team', role: 'Head physio', playerId: p.id, subject: `${pName(p)}: ${(p.injury?.type ?? 'injured').toLowerCase()}, out ${injuryDurationText(state, p)}`, body: [`${pName(p)} was hurt against ${them.name}${p.injury ? ` (${p.injury.type.toLowerCase()})` : ''} and should be out for about ${injuryDurationText(state, p)}.`, 'See the Medical screen for when he should be back, and whether to rush him.'] });
    if (p.suspendedFor > 0 && (pr.card === 'red' || p.yellowCards % 5 === 0)) addMessage(state, { category: 'match', from: 'League office', subject: `${pName(p)} suspended for the next match`, body: [pr.card === 'red' ? `${pName(p)} was sent off and is banned for one match.` : `${pName(p)} has reached ${p.yellowCards} yellow cards and is banned for one match.`] });
  }
}

/** Each new day: transfer windows open and close on their real dates. Every country's clubs do their winter
    business when their own window closes; your window brings news on opening, deadline day and closing; rumours
    start three weeks before your winter window. Logged so each happens once, even when days are skipped. */
/** Your league position and the board's target position, for the supporters. */
function standingOf(state: GameState) {
  const l = state.clubs[state.userClubId]?.league;
  if (!l || (state.course?.length ?? 0) < 5) return undefined; // early tables mean little
  const pos = leagueTableOf(state, l).findIndex((r) => r.clubId === state.userClubId) + 1;
  return pos ? { pos, target: boardTarget(state, state.userClubId).pos } : undefined;
}

function deliverScoutingReports(state: GameState) {
  { const found = scoutingNetworkDay(state); if (found.length) addMessage(state, { category: 'scouting', from: 'Chief scout', subject: `Scouting reports: ${found.length === 1 ? 'new recommendations' : `${found.length} assignments report`}`, body: [...found, 'They are on the Scouting screen, graded against our squad.'], link: { screen: 'scouting', label: 'See recommendations' } }); }
}

function staffContractNews(state:GameState,date:string) {
  forEachHuman(state,()=>{
    ensureSpecialistMarket(state,date);
    for(const {member,expired} of progressStaffContracts(state,date)) addMessage(state,{
      category:'board',from:member.name,subject:expired?'Staff contract expired':'Staff contract expires soon',
      body:[expired?'The staff member has left the club and is available to hire again.':'Review this contract on the Staff screen before it expires.'],
      link:{screen:'staff',label:'Staff'},
    });
    for(const course of progressStaffCourses(state,date))addMessage(state,{
      category:'board',from:course.memberName,subject:'Staff qualification completed',
      body:['The staff member completed a qualification course and improved their rating. Their current wage is unchanged.'],
      link:{screen:'staff',label:'Staff'},
    });
    for(const {member,outcome} of progressStaffCareers(state,date))addMessage(state,{
      category:'board',from:member.name,subject:outcome.status==='fulfilled'?'Staff career promise fulfilled':'Staff career promise missed',
      body:[outcome.status==='fulfilled'?'The staff member appreciates your support for their career.':'The staff member is disappointed by the missed career commitment. Future renewal expectations may increase.'],
      link:{screen:'staff',label:'Staff'},
    });
  });
}

function newDay(state: GameState) {
  if (seasonOver(state)) return;
  staffContractNews(state,today(state));
  let winter = new Map<string, string[]>(state.independentDailyProgress?.winterDeals ?? []);
  if (hasIndependentLiveCalendar(state) && !state.independentDailyProgress) forEachHuman(state, () => {
    scheduleDailyEvent(state, { id: 'training:' + state.userClubId + ':' + today(state), kind: 'training', subjectId: state.userClubId, date: today(state), minute: 540 });
    if (state.network?.assignments.length) scheduleDailyEvent(state, { id: 'scouting:' + state.userClubId + ':' + today(state), kind: 'scouting', subjectId: state.userClubId, date: today(state), minute: 660 });
  });
  runDailyEvents(state, today(state), hasIndependentLiveCalendar(state), {
    manager: () => {
      if (hasIndependentLiveCalendar(state)) {
        dailyOperatingFinance(state,today(state));
        progressAIStaffMarket(state,today(state));
        payInstallments(state,today(state));
        dailyDebtFinance(state,today(state));
        dailyFinancialDistress(state,today(state),(clubId,entered) => {
          if (!isHuman(state,clubId)) return;
          asClub(state,clubId,() => addMessage(state,{
            category: 'finance', from: 'Board',
            subject: entered ? 'Club enters financial administration' : 'Club exits financial administration',
            body: [entered ? 'Sustained overdrafts have triggered transfer and borrowing restrictions.' : 'The club has completed the required period of nonnegative cash.'],
            link: { screen: 'finances', label: 'Finances' },
          }));
        });
        const extras: Record<string, number> = {};
        forEachHuman(state, () => { extras[state.userClubId] = recoveryExtra(state); });
        applyDailyRecovery(state, today(state), extras);
        rehabilitateDaily(state, today(state));
      }
      forEachHuman(state, () => {
        if (hasIndependentLiveCalendar(state)) {
          let seed = 2166136261;
          for (const ch of today(state) + state.userClubId) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
          settlePlayingPromises(state, createRng(seed));
        }
        newDayFor(state);
      });
    },
    scheduled: () => {
      if (hasIndependentLiveCalendar(state)) advanceIntraday(state, today(state), 1439, minute => {
        if (minute >= 540) applyDailyAITraining(state, today(state));
        executeDueDailyEvents(state, today(state), {
          training: event => {
            if (!isHuman(state, event.subjectId)) return true;
            asClub(state, event.subjectId, () => applyDailyTraining(state, event.subjectId, today(state), squadOf(state, event.subjectId)));
            return true;
          },
          scouting: event => {
            if (!isHuman(state, event.subjectId)) return true; // obsolete assignment owner
            return runScoutingEvent(state, event.subjectId, () => deliverScoutingReports(state));
          },
        }, minute);
        if (minute >= 1080 && state.independentMoraleDate !== today(state)) {
          const extras: Record<string, { atmosphere: number; support: number; crisisPressure?: number }> = {};
          forEachHuman(state, () => { extras[state.userClubId] = { atmosphere: atmosphere(state), support: moraleRecoveryChance(state) + moraleBonus(state), crisisPressure: crisisEffects(state).moralePressure }; });
          applyDailyMorale(state, today(state), extras, (p, stage) => {
            if (!isHuman(state, p.clubId)) return;
            asClub(state, p.clubId, () => addMessage(state, {
              category: 'training', from: p.name, playerId: p.id,
              subject: stage === 'transfer-request-risk' ? 'Player considering a transfer' : stage === 'complaint' ? 'Serious player concerns' : 'Player unhappy',
              body: [stage === 'transfer-request-risk' ? `${p.name} is considering leaving if their situation does not improve.` : `${p.name} is unhappy with their current situation and wants to see improvements.`],
            }));
          });
          for (const p of progressRetirementPlans(state, today(state))) {
            if (isHuman(state, p.clubId)) asClub(state, p.clubId, () => addMessage(state, {
              category: 'media', from: p.name, playerId: p.id,
              subject: 'Player announces retirement',
              body: [`${p.name} has announced that this will be their final season in professional football.`, 'The player plans to finish the current domestic campaign before retiring.'],
              link: { screen: 'player', id: p.id, label: 'Player profile' },
            }));
          }
          applyAITransferRequests(state, today(state));
          forEachHuman(state, () => {
            for (const p of squadOf(state, state.userClubId)) {
              const integration = integrationFeedback(state,p,today(state));
              if (integration) addMessage(state,integration);
              dailyTransferRequest(state, p, today(state));
              const event = progressContractRequest(state,p,today(state),() => wageDemand(state,p,true),!wantsOut(state,p));
              if (event === 'opened') addMessage(state, {
                category:'transfers', from:p.name, playerId:p.id, subject:'Player requests a new contract',
                body:[p.contractRequest?.kind === 'security' ? 'The player wants a longer contract to secure their future.' : 'The player believes their current wage is below their market value.', 'Review the request and deadline in contract negotiations.'],
                link:{screen:'contract',id:p.id,label:'Review contract request'},
              });
              if (event === 'expired') addMessage(state, {
                category:'transfers', from:p.name, playerId:p.id, subject:'Contract request expired',
                body:['The contract request was not met by the deadline. The player has lost some trust in your management.'],
                link:{screen:'player',id:p.id,label:'Player happiness'},
              });
            }
            progressPlayerTrust(state, today(state));
            const previousUnrest = state.managerUnrest;
            const unrest = progressManagerUnrest(state, today(state));
            if (unrest) addMessage(state, {
              category: 'training', from: 'Assistant manager', role: 'Dressing room',
              subject: unrest === 'crisis' ? 'Dressing-room opposition crisis' : 'Growing dressing-room opposition',
              body: [unrest === 'crisis' ? 'A large share of influential first-team players have lost confidence in your management.' : 'A group of first-team players has persistently lost confidence in your management.', 'Player representatives are asking to discuss their concerns in Squad Dynamics.'],
              link: { screen: 'squad', id: 'Dynamics', label: 'Squad dynamics' },
            });
            if (boardCrisisEscalated(previousUnrest, state.managerUnrest)) addMessage(state, {
              category: 'board', from: 'Board', subject: 'Board concerned by prolonged dressing-room crisis',
              body: ['The dressing room has been in crisis for two weeks. Your board confidence is reduced until the situation improves.', 'Restore player trust and address the underlying concerns.'],
              link: { screen: 'squad', id: 'Dynamics', label: 'Squad dynamics' },
            });
          });
        }
        if (minute >= 1080 && state.independentDevelopmentDate !== today(state)) {
          const plans: Record<string, { factors: number[]; specialists:Record<string,number>; training: GameState['training'] }> = {};
          forEachHuman(state, () => {
            const ue = effects(state.training);
            plans[state.userClubId] = { training: state.training, specialists:specialistDevelopmentFactors(state), factors: Array.from({ length: 50 }, (_, age) => ue.development * developmentBoost(state) * trainingFacilityBoost(state) * youthDevelopmentBoost(state, age) * youthCoaching(state, age)) };
          });
          applyDailyDevelopment(state, today(state), p => {
            const plan = plans[p.clubId];
            return {
              factor: (plan ? plan.factors[Math.min(49, p.age)] * (plan.specialists[p.pos]??1) * trainingLearningFactor(plan.training, p) : feederDevelopment(state, p)*aiStaffDevelopmentFactor(state,p.clubId)) * youthPlayFactor(state, p) * playingTimeDevelopmentFactor(p, today(state)) * medicalTrainingFactor(state,p,today(state)),
              focus: plan?.training.focus[p.id],
              session: state.independentTrainingSessions?.[p.clubId],
            };
          });
        }
      });
    },
    broadcast: () => {
  const picks = pickTv(state);
  if (picks.length) cancelConflictingTestimonials(state);
  if (picks.length) forEachHuman(state, () => { for (const f of picks) if (f.homeId === state.userClubId || f.awayId === state.userClubId) {
    const opp = state.clubs[f.homeId === state.userClubId ? f.awayId : f.homeId];
    addMessage(state, { category: 'media', from: 'Commercial director', subject: `Picked for TV: ${opp.name}`, body: [`Our game against ${opp.name} will be shown live: kick-off moves to ${f.tv!.day} ${f.tv!.time}.`, `Each club earns a TV fee of ${Math.round(tvFee(state, f) / 1e4) / 100}M.`, ...(f.tv!.shift ? [`That is ${f.tv!.shift === 1 ? 'a day' : 'two days'} less rest before our next match.`] : [])] });
  } });
    },
    market: () => {
  if (!state.independentDailyProgress?.winterDeals) {
    winter = winterBusiness(state);
    if (state.independentDailyProgress) state.independentDailyProgress.winterDeals = [...winter];
  }
  for (const event of independentMarketEvents(state)) {
    (state.windowLog ??= {})[event.key] = true;
    let h = 0; for (const ch of event.key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const deals = runMarket(state, createRng((state.rngState ^ h) >>> 0), event.window, seasonLabel(event.year), event.country);
    forEachHuman(state, () => {
      if (state.clubs[state.userClubId]?.country === event.country) marketNews(state, event.window, deals.map(p => p.id));
    });
  }
    },
    notifications: () => forEachHuman(state, () => windowNews(state, winter)),
  });
}
/** A new day for the manager swapped in: youth candidates, promises, scouting, the pre-match press, badges. */
function newDayFor(state: GameState) {
  for(const plan of progressMedicalPlans(state))addMessage(state,{category:'training',from:plan.name,subject:'Medical workload plan completed',body:['The planned reduced-load period has ended. Review player fitness before selecting the next lineup.'],link:{screen:'medical',label:'Medical centre'}});
  ageScoutingIntel(state,today(state));
  settleContests(state);
  storyDay(state, today(state), state.calendar[Math.min(state.matchday, state.calendar.length) - 1]?.week ?? 0);
  { // about six weeks before the end: the head of youth presents next season's candidates
    const cue = state.calendar[Math.max(0, state.calendar.length - 7)]?.date;
    if (cue && today(state) >= cue && state.youth?.year !== state.year && state.clubs[state.userClubId]?.league) {
      state.youth = makeCandidates(state, youthPotentialBonus(state) + youthFacilityBonus(state) + youthIntakeBonus(state));
      addMessage(state, { category: 'youth', from: 'Head of youth development', subject: 'Next season\'s youth intake: choose who to sign', body: [...state.youth.comments, `There are ${state.youth.candidates.length} candidates. Pick up to ${MAX_SIGN} in the Academy; if you don't, I'll sign the best ${AUTO_SIGN} when the season turns.`], link: { screen: 'youth', label: 'See the candidates' } });
    }
  }
  for (const { p, kept } of checkContractPromises(state)) addMessage(state, { category: 'media', from: p.name, role: 'Player', playerId: p.id, subject: kept ? `${pName(p)}: “You kept your word”` : `${pName(p)}: “You promised me a signing”`,
    body: [kept ? `${pName(p)} is pleased: you promised a quality signing when he signed his contract, and one has arrived.` : `When ${pName(p)} signed his contract you promised a quality signing this window. None arrived. He is unhappy and will remember it the next time you talk contracts.`] });
  if (!hasIndependentLiveCalendar(state)) deliverScoutingReports(state);
  const replies=progressStaffAdvert(state);
  if(replies)addMessage(state,{category:'board',from:'Staff recruitment',subject:'Staff advertisement applications received',body:['New applicants are available on the Staff screen.'],link:{screen:'staff',label:'Staff'}});
  const expiredTalk=progressStaffTalks(state);
  if(expiredTalk)addMessage(state,{category:'board',from:expiredTalk.memberName,subject:'Staff talks expired',body:['The unsigned staff agreement or negotiation has expired. No contract was signed.'],link:{screen:'staff',label:'Staff'}});
  const staffDraft=technicalReviewDay(state);
  if(staffDraft)addMessage(state,{category:'board',from:state.staff?.technicalDirector?.name??'Technical director',subject:staffDraft.autoExecuted?'Technical director completed a staff action':'Technical director has a staff proposal',body:[staffDraft.autoExecuted?'A staff appointment or renewal was completed within your delegated authority. Review the action history on the Staff screen.':'Review the suggested appointment or renewal. No contract has been signed.'],link:{screen:'staff',label:'Staff'}});
  const meeting=progressRecruitmentMeeting(state);
  if(meeting)addMessage(state,{category:'scouting',from:'Chief scout',subject:'Scheduled recruitment meeting completed',body:['Review the dated squad projection and saved recruitment priorities on the Scouting screen. No transfer offers have been submitted.'],link:{screen:'scouting',label:'Scouting'}});
  const draft=directorReviewDay(state);
  if(draft)addMessage(state,{category:'scouting',from:state.staff?.directorOfFootball?.name??'Director of football',subject:'Director has prepared a transfer offer',body:['Review the proposed fee and contract terms on the Scouting screen. No offer has been submitted.'],playerId:draft.playerId,link:{screen:'scouting',label:'Review director proposal'}});
  { // the day before your match (or on the day): the pre-match press conference
    const nf = nextUserFixture(state);
    const nd = nf ? state.calendar[nf.matchday - 1]?.date : undefined;
    if (nf && nd && nf.comp !== 'friendly' && state.press?.fixtureId !== nf.id && (Date.parse(nd) - Date.parse(today(state))) / 86_400_000 <= 1) {
      const o = matchOdds(state, nf.homeId, nf.awayId, nf.neutral);
      state.press = preMatchConference(state, nf, derbyName(state, nf.homeId, nf.awayId), nf.homeId === state.userClubId ? o.home : o.away);
      addMessage(state, { category: 'media', from: 'Press officer', subject: `Pre-match press conference: ${state.press.opp}`, body: [`The press are waiting before the game against ${state.press.opp}: ${state.press.questions.length} questions. Answer them, or send your assistant.`], link: { screen: 'press', label: 'Go to the press room' } });
    }
  }
  { const b = checkBadge(state); if (b) addMessage(state, { category: 'board', from: 'Coaching association', subject: `You have passed the ${b.name}`, body: [`Congratulations: you now hold the ${b.name}. Your coaching attributes have improved.`, 'Bigger clubs look for higher licences when they appoint a manager. See the Career screen.'] }); }
}
/** Every country's clubs do their winter business when their own window closes (once). Returns today's deals by country. */
function winterBusiness(state: GameState) {
  const d = today(state), year = state.year;
  const log = (state.windowLog ??= {});
  const out = new Map<string, string[]>();
  const countries = new Set(Object.values(state.clubs).filter((c) => c.league).map((c) => c.country));
  for (const country of countries) {
    if (usesIndependentWindows(state, country)) continue;
    const w = windowsFor(country, year).find((x) => x.name === 'Winter');
    if (!w || d <= w.to || log[`${year}:market-${country}`]) continue;
    log[`${year}:market-${country}`] = true;
    let h = 0; for (const ch of country) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    out.set(country, runMarket(state, createRng((state.rngState ^ h ^ 0x6a616e) >>> 0), 'January', seasonLabel(year), country).map((p) => p.id));
  }
  return out;
}
/** Your window's news (opening, deadline day, closing), loan reports, rivals and youth leagues, for the manager swapped in. */
function windowNews(state: GameState, winter: Map<string, string[]>) {
  const d = today(state), year = state.year;
  const us = state.clubs[state.userClubId];
  const log = (state.windowLog ??= {});
  // with two managers, each one's news is logged separately
  const tag = hotSeat(state) ? `${state.userClubId}:` : '';
  const once = (key: string) => { const k = `${year}:${tag}${key}`; if (log[k]) return false; log[k] = true; return true; };
  const deals = winter.get(us.country);
  if (deals) marketNews(state, 'January', deals);
  if (d.endsWith('-01') && us.league && once(`loanrep-${d.slice(0, 7)}`)) monthlyLoanReports(state);
  lapseOptions(state);
  rivalsOf(state); // a new season or a new club brings new rivals
  for (const n of youthNews(state, youthDay(state))) addMessage(state, { category: 'youth', from: 'Head of youth development', ...n, link: { screen: 'youth', label: 'Academy' } });
  const fmt = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  for (const w of windowEventCandidates(state, us.country)) {
    const key = windowEventKey(state, us.country, w);
    const independent = usesIndependentWindows(state, us.country);
    if (w.name === 'Winter' && d >= addDays(w.from, -21) && d <= w.to && once(independent ? `rumours-${key}` : 'rumours-winter')) {
      // made once for the world; each manager gets their own news of them
      const made = log[`${year}:rumours-made-${independent ? key : 'January'}`];
      log[`${year}:rumours-made-${independent ? key : 'January'}`] = true;
      rumourNews(state, made ? (state.rumours ?? []).filter((r) => r.window === 'January') : makeRumours(state, createRng((state.rngState ^ 0x72756d) >>> 0), 'January'), 'January');
    }
    if (d >= w.from && d <= w.to && once(`open-${key}`)) {
      const expiring = squadOf(state, state.userClubId).filter((p) => p.squad === 'First team' && p.contractEnd <= contractSeasonYear(state, p.loan?.from ?? p.clubId));
      addMessage(state, { category: 'transfers', from: 'Director of football', subject: `The ${w.label} is open`, body: [
        `It closes on ${fmt(w.to)}. Bids, loans and signings can be made until then.`,
        ...(w.name === 'Winter' ? [expiring.length ? `${expiring.length} ${expiring.length === 1 ? 'player\'s contract ends' : 'players\' contracts end'} this season: ${expiring.map((p) => p.name).join(', ')}. Renew them from their profiles or they will leave for free.` : 'No contracts run out this season.'] : []),
      ] });
    }
    if (d === w.to && once(`deadline-${key}`)) addMessage(state, { category: 'transfers', from: 'Director of football', subject: `Deadline day: the ${w.label} closes tonight`, body: ['Any deal still to be done has to be done today. Follow the day live: late bids for our players, agents calling, and every deal around the league as it happens.'], link: { screen: 'deadline', label: 'Follow deadline day live' } });
    // squad registration: a reminder a week before the close, and the lists are frozen when it shuts
    if (d === addDays(w.to, -7) && compsFor(state, us.id).length && once(`reg-remind-${key}`))
      addMessage(state, { category: 'transfers', from: 'Director of football', subject: 'Squad registration closes in a week', body: [`Our lists for ${compsFor(state, us.id).map((c) => rulesFor(state, c)!.name).join(' and ')} are frozen when the ${w.label} closes. Check them on the Squad screen (Registration): anyone not registered can't play in that competition until the next window.`], link: { screen: 'squad', label: 'Squad registration' } });
    if (d > w.to && once(`closed-${key}`)) {
      const notes = freezeLists(state, us.id);
      if (notes.length) addMessage(state, { category: 'transfers', from: 'Director of football', subject: 'Squad lists registered', body: notes });
      state.negotiations = {};
      addMessage(state, { category: 'transfers', from: 'Director of football', subject: `The ${w.label} has closed`, body: ['No more signings until the next window. Bids still open have lapsed.'] });
    }
  }
}

/** The spending rules' verdicts at the season's turn, for the manager swapped in: their own, and their league's. */
function spendingNews(state: GameState, verdicts: import('./rules').Verdict[]) {
  const us = state.clubs[state.userClubId];
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const mine = verdicts.find((v) => v.clubId === us.id);
  if (mine) addMessage(state, { category: 'board', from: 'League office', role: 'Spending rules', subject: mine.deduction ? 'Spending rules: points deducted' : mine.banUntil ? 'Spending rules: a transfer ban' : mine.fine ? 'Spending rules: a fine' : 'Spending rules: a warning', body: [
    `Our squad cost was ${pct(mine.ratio)} of income, over the league's limit of ${pct(mine.limit)}.`,
    ...(mine.fine ? [`The league has fined us ${Math.round(mine.fine / 1e5) / 10}M.`] : ['This is a warning: a second season over the limit brings a fine.']),
    ...(mine.banUntil ? [`We may not sign or borrow players until the summer window closes on ${mine.banUntil}.`] : mine.fine ? ['A third season over the limit brings a transfer ban.'] : []),
    ...(mine.deduction ? [`The league has taken ${mine.deduction} points off us for next season.`] : []),
    'See the Finances screen.'], link: { screen: 'finances', label: 'Finances' } });
  const others = verdicts.filter((v) => v.clubId !== us.id && !isHuman(state, v.clubId) && state.clubs[v.clubId]?.league === us.league);
  if (others.length) addMessage(state, { category: 'media', from: 'Football news', subject: `Spending rules: ${others.length} ${others.length === 1 ? 'club' : 'clubs'} over the limit`, body:
    others.map((v) => `${state.clubs[v.clubId].name}: ${pct(v.ratio)} of income, ${v.fine ? `fined ${Math.round(v.fine / 1e5) / 10}M` : 'a warning'}.`) });
}

function seasonEndMessage(state: GameState) {
  const us = state.clubs[state.userClubId];
  if (!us.league) return;
  const table = leagueTableOf(state, us.league);
  const pos = table.findIndex((t) => t.clubId === us.id) + 1;
  const target = boardTarget(state, us.id);
  const mv = promotionsAndRelegations(state).moves[us.id];
  const ok = pos <= target.pos || mv?.dir === 'promoted';
  { const sm = scenarioSeasonEnd(state); if (sm) addMessage(state, { category: 'board', from: 'Challenge', ...sm, link: { screen: 'career', label: 'Career' } }); }
  { // sponsors' bonuses and deals ending; heavy debt worries the board
    const lines = sponsorSeasonEnd(state, ok);
    const owed = totalDebt(state), heavy = owed > (us.reputation ** 2) * 6000;
    if (heavy && state.career) state.career.trust = Math.max(0, state.career.trust - 5);
    if (lines.length || heavy) addMessage(state, { category: 'finance', from: 'Commercial director', subject: 'Sponsors and the bank', body: [...lines, ...(heavy ? [`The board is uneasy about our debt (${Math.round(owed / 1e6)}M in outstanding financing).`] : [])], link: { screen: 'finances', label: 'Finances' } });
  }
  const l = leagueDef(state, us.league);
  const title = l?.titlePlayoff ? state.cups[`tp-${l.id}`] : undefined;
  const champion = l?.titlePlayoff ? title?.winner === us.id : pos === 1;
  addMessage(state, { category: 'board', from: 'The board', role: us.name, subject: champion ? `Champions! ${l?.titlePlayoff ? `You won the ${l.titlePlayoff.trophy}. ` : ''}The board is overjoyed` : mv?.dir === 'promoted' ? 'Promoted! The board is delighted' : mv?.dir === 'relegated' ? 'Relegated. A painful day for the club' : ok ? 'Season review: target met' : 'Season review: below expectations',
    body: [`We finished ${ordinal(pos)} in ${withThe(leagueName(state, us.league))}. The target was ${target.text}.${predictedPos(state, us.id) ? ` The pundits had us down for ${ordinal(predictedPos(state, us.id)!)}.` : ''}`,
      mv ? `Next season we play in ${withThe(leagueName(state, mv.to))}.${mv.dir === 'relegated' ? ' The board expects an immediate return.' : ''}` : ok ? 'The board is pleased with your work.' : 'The board expects improvement next season.',
      'Start the new season from the home screen when you are ready.'], link: { screen: 'review', label: 'Season review and card' } });
}

/** News of continental places changing hands; your own country's change comes from the board. */
function coefficientNews(state: GameState, moves: import('./coefficients').CoefMove[]) {
  const name = (c: string) => state.world.countries.find((k) => k.id === c)?.name ?? c;
  const mine = state.clubs[state.userClubId]?.country;
  for (const m of moves) {
    const def = state.world.continental.find((k) => k.id === m.comp)!;
    const comp = def.short ?? def.name;
    const ours = m.up === mine || m.down === mine;
    const nth = (n: number) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][n] ?? String(n);
    addMessage(state, { category: ours ? 'board' : 'media', from: ours ? 'The board' : 'Continental desk', subject: `${name(m.up)} take a ${comp} place from ${name(m.down)}`, body: [
      `Five seasons of continental results have moved the country rankings. From next season ${name(m.up)} have ${nth(def.places[m.up])} ${comp} ${def.places[m.up] === 1 ? 'place' : 'places'}, and ${name(m.down)} ${nth(def.places[m.down])}.`,
      ...(m.up === mine ? ['One more of our league\'s clubs will play in it. Good news for everyone chasing the top places.'] : m.down === mine ? ['One fewer of our league\'s clubs will play in it, so the race for those places gets tighter. Strong continental runs win places back.'] : []),
    ], link: { screen: 'table', label: 'Country rankings' } });
  }
}

/** A league table (the user's league by default). */
export function leagueTable(state: GameState, leagueId = state.clubs[state.userClubId].league ?? state.world.leagues[0].id): TableRow[] {
  return leagueTableOf(state, leagueId);
}

export function ordinal(n: number) { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }

function award(state: GameState, clubId: string | undefined, name: string, tier: Trophy['tier'], label: string) {
  if (!clubId) return;
  const cab = (state.trophies[clubId] ??= []);
  let t = cab.find((x) => x.name === name);
  if (!t) { t = { name, tier, seasons: [] }; cab.push(t); }
  t.seasons.push(label);
  if (clubId === state.userClubId) state.manager.trophies.push(`${name} ${label}`);
}

/** Closes the season: history, trophies, promotion and relegation, careers, ageing, contracts, youth intake, next season's draw. */
const STAGE = ['Winners', 'Final', 'Semi-final', 'Quarter-final', 'Round of 16', 'Knockout play-off', 'Round of 32', 'Round of 64', 'Round of 128', 'First round', 'Group stage', 'League phase'];

export function startNewSeason(state: GameState) {
  if (hasIndependentLiveCalendar(state)) throw new Error('Independent calendars cannot use the shared season reset');
  if (!seasonOver(state)) throw new Error('Season not finished');
  withSquadIndex(state, () => rollover(state));
  delete state.today; // the new season starts on its first fixture date
  delete state.talks;
  if (state.windowLog) for (const k of Object.keys(state.windowLog)) if (!k.startsWith(`${state.year}:`) && !k.startsWith('independent-market:')) delete state.windowLog[k];
  if (state.tvRounds) for (const k of Object.keys(state.tvRounds)) if (!k.startsWith(`${state.year}:`)) delete state.tvRounds[k];
  tagNamesakes(state); // new youngsters may share a name with someone
  recordValuations(state);
}

function rollover(state: GameState) {
  const rng = createRng(state.rngState ^ 0x9e3779b9);
  const fansAtEnd: Record<string, number | undefined> = {}, targetAtEnd: Record<string, string | undefined> = {};
  forEachHuman(state, () => {
    fansAtEnd[state.userClubId] = state.fans?.mood;
    targetAtEnd[state.userClubId] = state.clubs[state.userClubId]?.league ? boardTarget(state, state.userClubId).text : undefined;
    if (state.fans) fansNewSeason(state);
    fadeFansAbroad(state);
    scenarioRollover(state);
    delete state.injuryLog;
  });
  const label = seasonLabel(state.year);
  const { moves, champions } = promotionsAndRelegations(state);
  const honours: Record<string, string> = {};
  const best = (id: string, kinds: string[]) => Object.values(state.comps).filter((c) => kinds.includes(c.kind)).map((c) => cupResult(state, c.id, id)).filter(Boolean)
    .sort((a, b) => STAGE.indexOf(a!) - STAGE.indexOf(b!))[0];
  for (const l of state.world.leagues) {
    const t = leagueTableOf(state, l.id);
    const mainCup = state.world.cups.find((c) => c.country === l.country && c.main);
    const secondCup = state.world.cups.find((c) => c.country === l.country && !c.main);
    t.forEach((row, i) => {
      const squad = squadOf(state, row.clubId);
      const top = squad.slice().sort((a, b) => b.current.goals - a.current.goals)[0];
      const rec: SeasonRecord = { season: label, division: l.name, pos: i + 1, pts: row.pts, champion: state.clubs[champions[l.id] ?? t[0].clubId].name,
        topScorer: top && top.current.goals ? { name: top.name, goals: top.current.goals } : undefined,
        manager: row.clubId === state.userClubId ? state.managerName : isHuman(state, row.clubId) ? hotSeat(state)!.humans.find((h) => h.clubId === row.clubId)!.managerName : 'AI manager', isYou: isHuman(state, row.clubId),
        movement: moves[row.clubId]?.dir,
        cup: mainCup ? cupResult(state, mainCup.id, row.clubId) : undefined, leagueCup: secondCup ? cupResult(state, secondCup.id, row.clubId) : undefined,
        europe: best(row.clubId, ['continental']) };
      (state.history[row.clubId] ??= []).unshift(rec);
    });
    if (champions[l.id]) { const name = l.zones ? CLAUSURA : l.titlePlayoff?.trophy ?? l.name; award(state, champions[l.id], name, 'league', label); honours[champions[l.id]] = name; }
    { const ap = l.zones ? state.cups[`tpa-${l.id}`]?.winner : undefined; if (ap) { award(state, ap, APERTURA, 'league', label); honours[ap] = honours[ap] ? `${honours[ap]}, ${APERTURA}` : APERTURA; } }
    if (l.titlePlayoff?.shield && t[0]) award(state, t[0].clubId, l.titlePlayoff.shield, 'cup', label);
  }
  for (const c of Object.values(state.comps)) {
    if (c.kind === 'league' || c.kind === 'playoff' || c.kind === 'title') continue;
    const w = state.cups[c.id]?.winner;
    if (!w) continue;
    award(state, w, c.name, c.kind === 'continental' ? 'continental' : c.kind === 'super' ? 'super' : 'cup', label);
    if (c.kind !== 'super') honours[w] = honours[w] ? `${honours[w]}, ${c.name}` : c.name;
  }
  // the board's verdict on your season, vacancies elsewhere, and offers
  const vac = vacanciesAfterSeason(state, rng, (id) => boardTarget(state, id));
  managersAfterSeason(state, rng, vac, honours, (id) => boardTarget(state, id));
  forEachHuman(state, () => {
    { const gm = judgeGoals(state); if (gm) addMessage(state, { category: 'training', from: 'Assistant manager', role: 'Players\' goals', ...gm }); }
    const c = career(state);
    const us = state.clubs[state.userClubId];
    // every club without a manager now: this summer's sackings, retirements and jobs still open
    const open = Object.keys(state.clubs).filter((id) => !isHuman(state, id) && state.clubs[id].league && !managerOf(state, id));
    if (us.league) {
      const target = boardTarget(state, us.id);
      const t = leagueTableOf(state, us.league);
      const pos = t.findIndex((r) => r.clubId === us.id) + 1;
      const won = Object.values(state.comps).filter((x) => x.kind !== 'league' && x.kind !== 'playoff' && state.cups[x.id]?.winner === us.id).length;
      let sacked = seasonVerdict(state, target, { pos, champion: pos === 1, promoted: moves[us.id]?.dir === 'promoted', relegated: moves[us.id]?.dir === 'relegated', trophies: won });
      // the club vision: each objective judged, moving the board's trust
      const vj = judgeVision(state);
      c.trust = clamp(c.trust + vj.trust, 0, 100);
      if (!sacked && c.trust < 25) sacked = true;
      addMessage(state, { category: 'board', from: 'The board', role: us.name, subject: `Club vision: ${vj.trust >= 0 ? 'on course' : 'falling short'}`, body: [
        ...vj.lines, vj.trust >= 0 ? `The board's trust in you rises (${vj.trust >= 0 ? '+' : ''}${vj.trust}).` : `The board's trust in you falls (${vj.trust}).`] });
      if (!sacked) {
        const renewed = renewVisionIfDone(state);
        const takeover = maybeTakeover(state, createRng((state.rngState ^ 0x7a6b0e) >>> 0));
        if (takeover) addMessage(state, { category: 'board', from: 'Club statement', role: us.name, subject: 'The club has new owners', body: [...takeover, 'See the new club vision on the Career screen.'] });
        else if (renewed) addMessage(state, { category: 'board', from: 'The board', role: us.name, subject: 'A new club vision', body: [`The board has set new objectives: ${visionOf(state).goals.map((g) => g.text.toLowerCase()).join('; ')}.`] });
      }
      c.vacancies = open;
      c.offers = sacked ? makeOffers(state, rng, c.vacancies, 'sacked') : c.trust >= 60 ? makeOffers(state, rng, c.vacancies, 'good') : [];
      // a contract that runs out now: renewed if the board still believes in you, otherwise you leave
      if (!sacked && c.contract && c.contract.until <= state.year) {
        if (c.trust >= 45) {
          const old = c.contract.wage;
          c.contract = { wage: Math.max(Math.round(old * (pos === 1 ? 1.25 : 1.1) / 1000) * 1000, managerWage(state, us.id)), until: state.year + 2 };
          addMessage(state, { category: 'board', from: 'The board', role: us.name, subject: 'Your contract is renewed', body: [
            `Your contract was due to end this summer. The board has extended it for two more seasons, with your wage up from ${Math.round(old / 1000)}k to ${Math.round(c.contract.wage / 1000)}k a week.`] });
        } else {
          c.sacked = true;
          c.offers = makeOffers(state, rng, c.vacancies, 'sacked');
          addMessage(state, { category: 'board', from: 'The board', role: us.name, subject: 'Your contract will not be renewed', body: [
            `Your contract ends this summer and the board has decided not to offer a new one.`,
            `${c.offers.length} club${c.offers.length === 1 ? '' : 's'} would give you a new start, and ${c.vacancies.length} clubs are looking for a manager. Choose your next job on the Career screen.`] });
        }
      }
      if (sacked) {
        const comp = compensation(state);
        c.earnings = (c.earnings ?? 0) + comp;
        c.sacked = true;
        addMessage(state, { category: 'board', from: 'The board', role: us.name, subject: 'You have been sacked', body: [
          `Finishing ${ordinal(pos)} against a target of ${target.text} was not good enough. The board has ended your contract, with ${Math.round(comp / 1e5) / 10}M in compensation.`,
          `${c.offers.length} club${c.offers.length === 1 ? '' : 's'} would give you a new start, and ${c.vacancies.length} clubs are looking for a manager. Choose your next job on the Career screen.`] });
      } else if (c.offers.length) {
        addMessage(state, { category: 'board', from: 'Your agent', subject: `${c.offers.length} club${c.offers.length === 1 ? '' : 's'} want you`, body: [
          ...c.offers.map((o) => o.note), 'You can accept on the Career screen until the end of next season, or stay where you are.'] });
      }
    }
    afterSeason(state, { promoted: moves[state.userClubId]?.dir === 'promoted', champion: Object.values(champions).includes(state.userClubId) });
  });
  const tables = Object.fromEntries(state.world.leagues.map((l) => [l.id, leagueTableOf(state, l.id)]));
  const moneyAll = seasonFinances(state, tables, moves);
  const verdicts = judgeSpending(state); // the spending rules, on this season's books
  // Independent random stream so acquisitions do not perturb match/market RNG.
  const ownerRng = createRng((state.seed ^ Math.imul(state.year, 0x45d9f3b) ^ 0x4f574e) >>> 0);
  for (const club of Object.values(state.clubs)) {
    if (!club.league || club.reserve || isHuman(state, club.id)) continue;
    const news = takeoverClub(state, club.id, ownerRng);
    if (news) forEachHuman(state, () => {
      if (state.clubs[state.userClubId].league === club.league) addMessage(state, { category: 'media', from: 'Football news', subject: `${club.name} has new owners`, body: news });
    });
  }
  { const moves = updateCoefficients(state); forEachHuman(state, () => coefficientNews(state, moves)); } // places for next season follow the country rankings
  const nextQualified = qualifiers(state);

  // the summer's international tournaments, with this season's squads
  // your live tournament (if you managed one this summer) is already played; the rest are simulated now
  const lived = state.summer ? summerStep(state) : undefined;
  const played = state.summer && lived?.run ? { id: state.summer.id, run: lived.run } : undefined;
  state.summer = undefined;
  for (const run of playSummer(state, rng, played)) {
    const t = run.tournament;
    forEachHuman(state, () => {
    // each manager hears about their own players
    const mine = Object.entries(t.squads).flatMap(([code, ids]) => ids.filter((pid) => state.players[pid]?.clubId === state.userClubId)
      .map((pid) => ({ id: pid, name: state.players[pid].name, nation: code, reached: run.reached[code] ?? 'Group stage' })));
    addMessage(state, { category: 'media', from: 'International desk', subject: `${NATION[t.winner].name} win the ${t.name}`, body: [
      ...run.messages,
      ...(mine.length ? [`${mine.length} of our players went: ${mine.map((p) => `${pName(p)} (${NATION[p.nation].name}, ${p.reached.toLowerCase()})`).join(', ')}.`] : ['None of our players were called up.']),
      ...mine.filter((p) => p.reached === 'Winners').map((p) => `${pName(p)} is a champion with ${NATION[p.nation].name}!`),
    ] });
    });
    forEachHuman(state, () => {
    const un = run.userNations?.[state.userClubId] ?? run.userNation;
    if (un && state.nationalJob && un.code === state.nationalJob.code) {
      const nation = NATION[un.code].name;
      if (un.reached === 'Winners') state.manager.trophies.push(t.name);
      afterTournament(state, t.name, un.reached);
      const verdict = un.reached === 'Winners' ? `You won the ${t.name} with ${nation}!`
        : un.reached === 'Did not qualify' ? `${nation} failed to qualify for the ${t.name}.`
        : un.reached === 'Runners-up' ? `${nation} lost the final of the ${t.name}.`
        : un.reached === 'Group stage' ? `${nation} went out in the group stage of the ${t.name}.`
        : `${nation} reached the ${un.reached.toLowerCase()} of the ${t.name}.`;
      // a big nation that goes out early (or misses out) dismisses its manager
      const rank = nationRanking(state, createRng(state.year)).findIndex((q) => q.code === un.code) + 1;
      const sacked = (un.reached === 'Did not qualify' || un.reached === 'Group stage') && rank <= 16;
      addMessage(state, { category: 'board', from: `${nation} FA`, role: 'National team', subject: sacked ? `${nation} dismiss you` : `${t.name}: ${un.reached}`, body: [
        verdict,
        `Your record with ${nation}: ${state.nationalJob.w} won, ${state.nationalJob.d} drawn, ${state.nationalJob.l} lost.`,
        sacked ? 'The federation expected much more and has ended your contract. Other nations may still call.' : 'The federation would like you to stay on.',
      ] });
      if (sacked) state.nationalJob = undefined;
    }
    });
  }
  forEachHuman(state, () => tidySelection(state));

  recordSeason(state, label);
  {
    const a = seasonAwards(state, label);
    forEachHuman(state, () => {
      archiveReview(state, targetAtEnd[state.userClubId], fansAtEnd[state.userClubId]);
      addMessage(state, { category: 'media', from: 'Football awards', subject: a.ball[0] ? `${a.ball[0].name} wins the Golden Ball` : `${label} awards`, body: awardsMessage(state, a) });
    });
  }
  for (const p of Object.values(state.players)) {
    if (p.current.apps) p.career.unshift({ season: label, club: `${state.clubs[p.clubId]?.name ?? 'Free agent'}${p.loan ? ' (loan)' : ''}`, apps: p.current.apps, goals: p.current.goals, rating: Math.round((p.current.ratingSum / p.current.apps) * 100) / 100, honour: honours[p.clubId] });
    if (p.career.length > 12) p.career.length = 12;
    p.current = { apps: 0, goals: 0, assists: 0, ratingSum: 0 };
    p.yellowCards = 0; p.suspendedFor = 0;
  }
  noteTrainingSeason(state); // a season towards being homegrown / locally trained, for players aged 15 to 21
  returnLoans(state, (id) => moves[id]?.dir === 'relegated');
  expireContracts(state);
  for (const p of Object.values(state.players)) {
    develop(rng, p, p.career[0]?.apps ?? 0);
    p.age++;
    // your players' development history, season by season (visible attributes only)
    if (isHuman(state, p.clubId)) { (p.history ??= []).push({ season: seasonLabel(state.year + 1), ...groupAverages(p) }); if (p.history.length > 15) p.history.shift(); }
    p.value = Math.round(valueFor(p.ability, p.potential, p.age) * awardPremium(p, label));
  }
  for (const b of state.bids) if (b.status === 'open') b.status = 'expired';
  state.negotiations = {};
  for (const p of Object.values(state.players)) {
    if (p.age >= 36 || (p.age >= 33 && p.ability < 80) || (p.clubId === FREE_AGENT && p.age >= 34)) {
      const bye = farewell(state, p);
      if (bye) addMessage(state, { category: 'media', from: 'Club media', ...bye });
      // a respected player may move into management
      const mat = managerMaterial(p);
      if (mat && rng.chance(0.5)) addFormerPlayer(state, p, p.career[0]?.club.replace(' (loan)', '') ?? state.clubs[p.clubId]?.name ?? 'his clubs', mat);
      removePlayer(state, p);
    }
  }
  // promotion and relegation
  for (const [id, m] of Object.entries(moves)) {
    const c = state.clubs[id];
    c.league = m.to;
    c.division = leagueDef(state, m.to)!.tier;
    c.reputation = clamp(c.reputation + (m.dir === 'promoted' ? 4 : -4), 15, 95);
  }
  resetLeagueCache(state);
  forEachHuman(state, () => {
  summerWages(state, moves[state.userClubId]?.dir);
  { const lines = affiliateSummer(state); if (lines.length) addMessage(state, { category: 'finance', from: 'Director of football', subject: 'Affiliate clubs: this season\'s fees', body: lines, link: { screen: 'affiliates', label: 'Affiliate clubs' } }); }
  });

  state.year++;
  const summerDeals = runMarket(state, rng, 'Summer', seasonLabel(state.year), undefined, { buyer: id => !usesIndependentWindows(state, state.clubs[id]?.country) });
  aiTransfers(state, rng);
  forEachHuman(state, () => marketNews(state, 'Summer', summerDeals.map((p) => p.id)));
  pruneFreeAgents(state);
  {
    // free agents by position, best first: built once (scanning every player per gap was slow)
    const fas = new Map<string, Player[]>();
    for (const p of Object.values(state.players)) if (p.clubId === FREE_AGENT && p.age <= 33) { const l = fas.get(p.pos); if (l) l.push(p); else fas.set(p.pos, [p]); }
    for (const l of fas.values()) l.sort((a, b) => b.ability - a.ability);
    for (const c of Object.values(state.clubs)) asClub(state, c.id, () => refillSquad(state, rng, c, fas));
  }
  youthIntake(state, rng);
  forEachHuman(state, () => {
  refreshPool(state, rng);
  state.preseason = 0; state.friendlyFees = {};
  makeFriendlyOffers(state, rng);
  const opened = finishBuilding(state);
  if (opened) addMessage(state, { category: 'board', from: 'The board', role: state.clubs[state.userClubId].name, subject: opened.startsWith('The move') ? 'Our new ground is open' : opened.includes(' done. ') ? 'The new ground: building work' : 'The new stands are open', body: [opened] });
  });
  state.qualified = nextQualified;
  buildComps(state);
  state.calendar = makeCalendar(state, state.year);
  setupSeason(state, rng);
  state.matchday = 1;
  delete state.today;
  resolveRoundConflicts(state);
  staffContractNews(state,today(state));
  state.rngState = rng.state();
  for (const p of Object.values(state.players)) { p.caStart = p.ability; p.progress = {}; p.condition = 95; }
  makePredictions(state);
  forEachHuman(state, () => {
  state.lineup = state.tactics ? repairTacticXi(state.formation,state.lineup,squadOf(state,state.userClubId)) : pickLineup(squadOf(state, state.userClubId), state.formation);
  if(state.tactics)snapshotTacticSelection(state);
  setGoals(state);
  { const pv = previewMessage(state); if (pv) addMessage(state, { category: 'media', from: 'Season preview', ...pv }); }
  const money = moneyAll[state.userClubId] ?? { prize: 0, transferBudget: state.clubs[state.userClubId].transferBudget, wageBudget: state.clubs[state.userClubId].wageBudget, reputation: state.clubs[state.userClubId].reputation, repChange: 0, balance: state.clubs[state.userClubId].balance };
  const userMove = moves[state.userClubId]?.dir;
  state.lastLedger = state.ledger;
  state.ledger = emptyLedger();
  state.ledger.balanceHistory.push(state.clubs[state.userClubId].balance);
  const us = state.clubs[state.userClubId];
  const target = boardTarget(state, us.id);
  const m = (n: number) => `${Math.round(n / 1e5) / 10}M`;
  addMessage(state, { category: 'board', from: 'The board', role: us.name, subject: `New season: ${seasonLabel(state.year)} in ${withThe(leagueName(state, us.league))}`, body: [
    `${userMove === 'promoted' ? 'Welcome to a higher level! ' : userMove === 'relegated' ? 'A new start after relegation. ' : ''}The board's target: ${target.text}.`,
    `Prize money last season: ${m(money.prize)}. Club reputation ${money.repChange > 0 ? 'rose' : money.repChange < 0 ? 'fell' : 'held steady'} (${us.reputation}).`,
    `Your transfer budget is ${m(money.transferBudget)} and the wage budget is ${Math.round(money.wageBudget / 1000)}k a week.`,
    ...Object.values(state.comps).filter((c) => c.kind === 'continental' && (state.qualified[c.id] ?? []).includes(us.id)).map((c) => `We have qualified for ${withThe(c.name)}.`),
    ...(money.balance < 0 ? ['The club is in debt. The board has cut the transfer budget and expects you to sell before buying.'] : [])] });
  if (!state.nationalJob) {
    const offers = jobOffers(state, nationRanking(state, createRng(state.year * 100 + 7)).map((q) => q.code));
    if (offers.length) addMessage(state, { category: 'board', from: 'International football', subject: 'National teams would talk to you', body: [
      `With your reputation (${managerReputation(state)}), these national teams would appoint you alongside your club job: ${offers.map((o) => NATION[o.code].name).join(', ')}.`,
      'See International → National team to take a job, pick your squad and formation.'] });
  }
  spendingNews(state, verdicts);
  });
}

/** CA moves toward PA for young players, declines after 30; attributes follow. */

export function refillSquad(state: GameState, rng: ReturnType<typeof createRng>, c: Club, fas: Map<string, Player[]>, year = contractSeasonYear(state, c.id)) {
  const ft = firstTeam(state, c.id);
  const ai = !isHuman(state, c.id);
  const constrained = ai && constrainedSquad(state, c.id);
  const need: Record<string, number> = {};
  for (const pos of constrained ? RECOVERY_SQUAD_TEMPLATE : SQUAD_TEMPLATE) need[pos] = (need[pos] ?? 0) + 1;
  for (const p of ft) if (need[p.pos]) need[p.pos]--;
  for (const [pos, n] of Object.entries(need)) {
    for (let i = 0; i < n; i++) {
      // AI clubs promote their best youth player at that position first, else sign someone
      const youth = squadOf(state, c.id).filter((p) => p.squad !== 'First team' && p.pos === pos && p.age >= 18 && (!ai || (constrained ? wageFor(p.ability, c.reputation) <= emergencyCoverageWage(c.reputation) : aiCanCommitWage(state,c.id,wageFor(p.ability,c.reputation),p.wage)))).sort((a, b) => b.ability - a.ability)[0];
      if (youth && ai) { promote(state, youth.id, false); continue; }
      const level = 60 + c.reputation * 1.1;
      const list = fas.get(pos) ?? [];
      const at = ai && !inAdministration(c) ? list.findIndex((p) => p.clubId === FREE_AGENT && (constrained ? wageFor(p.ability,c.reputation) <= emergencyCoverageWage(c.reputation) : p.ability >= level - 25 && aiCanCommitWage(state,c.id,wageFor(p.ability,c.reputation)))) : -1;
      const fa = at >= 0 ? list.splice(at, 1)[0] : undefined;
      if (fa) {
        Object.assign(fa, { clubId: c.id, number: freeNumber(state, c.id), wage: wageFor(fa.ability, c.reputation), contractEnd: year + (constrained ? 1 : 2), joined: year });
        noteJoined(state, fa);
        continue;
      }
      const age = rng.int(22, 29);
      const ca = constrained ? rng.int(45,65) : clamp(Math.round(rng.normal(60 + c.reputation * 1.1, 8)), 60, 185);
      const p = makePlayer(rng, { id: `p${state.nextId++}`, clubId: c.id, pos: pos as Player['pos'], ca, pa: ca + rng.int(0, 10), age, squad: 'First team', number: freeNumber(state, c.id), year: year, reputation: c.reputation, country: c.country });
      if (ai && (constrained || !aiCanCommitWage(state,c.id,p.wage))) {
        // Minimum viable squad exception, not a normal market signing.
        const minimum = RECOVERY_SQUAD_TEMPLATE.filter(x => x === pos).length;
        if (firstTeam(state,c.id).filter(q => q.pos === pos).length >= minimum) continue;
        p.wage = Math.min(p.wage, emergencyCoverageWage(c.reputation));
        p.contractEnd = year + 1;
      }
      state.players[p.id] = p; noteJoined(state, p);
      if (c.id === state.userClubId) addMessage(state, { category: 'transfers', from: 'Director of football', subject: `${pName(p)} (${p.pos}) joins on a free transfer`, body: [`To keep the squad at full strength, we have signed ${pName(p)}, ${p.age}, a ${p.pos}.`] });
    }
  }
}

/**
 * Summer business for computer-run clubs: rich clubs buy better players (releasing their weakest),
 * clubs deep in debt sell their most valuable player abroad. Keeps money moving and squads competitive.
 */
function aiTransfers(state: GameState, rng: ReturnType<typeof createRng>) {
  for (const c of Object.values(state.clubs)) {
    if (isHuman(state, c.id) || !c.league) continue;
    if (recoverAIClub(state, c.id)) continue;
    const ft = firstTeam(state, c.id);
    let spend = spendable(state, c.id);
    for (let i = 0; i < 2 && spend > 0; i++) {
      const level = 60 + c.reputation * 1.15;
      const weakest = ft.filter((p) => p.clubId === c.id).sort((a, b) => a.ability - b.ability)[0];
      if (!weakest) break;
      const age = rng.int(21, 28);
      const ca = clamp(Math.round(level + rng.int(0, 12)), 60, 190);
      const fee = valueFor(ca, ca + 5, age);
      if (fee > Math.min(spend, spendable(state, c.id)) || !aiCanCommitWage(state, c.id, wageFor(ca, c.reputation), weakest.wage)) break;
      const p = makePlayer(rng, { id: `p${state.nextId++}`, clubId: c.id, pos: weakest.pos, ca, pa: ca + rng.int(0, 8), age, squad: 'First team', number: weakest.number, year: state.year, reputation: c.reputation, country: c.country });
      if (!aiCanCommitWage(state, c.id, p.wage, weakest.wage)) break;
      p.joined = state.year;
      state.players[p.id] = p; noteJoined(state, p);
      Object.assign(weakest, { clubId: FREE_AGENT, captain: false });
      noteJoined(state, weakest);
      c.balance -= fee; c.transferBudget = Math.max(0, c.transferBudget - fee); spend -= fee;
    }
  }
}

/** Keeps the free-agent pool to the 120 best players under 31. */
function pruneFreeAgents(state: GameState) {
  const free = Object.values(state.players).filter((p) => p.clubId === FREE_AGENT).sort((a, b) => b.ability - a.ability);
  free.forEach((p, i) => { if (i >= 120 || p.age >= 31) removePlayer(state, p); });
}

function freeNumber(state: GameState, clubId: string) {
  const used = new Set(squadOf(state, clubId).map((p) => p.number));
  for (let n = 2; n < 99; n++) if (!used.has(n)) return n;
  return 99;
}

function youthIntake(state: GameState, rng: ReturnType<typeof createRng>) {
  for (const c of Object.values(state.clubs)) {
    if (!c.league || (c.country !== state.world.userCountry && !isHuman(state, c.id))) continue; // youth academies are simulated in the user's country only
    asClub(state, c.id, () => youthIntakeAt(state, rng, c));
  }
}
export function youthIntakeAt(state: GameState, rng: ReturnType<typeof createRng>, c: Club, year = contractSeasonYear(state, c.id)) {
  {
    // U21 players who turn 22 leave if not promoted; U18 aged 18+ move up to U21
    for (const p of [...squadOf(state, c.id)]) {
      if (p.squad === 'U18' && p.age >= 18) p.squad = 'U21';
      else if (p.squad === 'U21' && p.age >= 22) removePlayer(state, p);
    }
    if (c.id === state.userClubId && state.youth) {
      // your chosen candidates join (the best four if you didn't choose)
      const joined = signIntake(state, (p) => { const id = `p${state.nextId++}`; Object.assign(p, { id, clubId: c.id, number: freeNumber(state, c.id), ...(state.independentDomesticSeasons?.[c.league ?? ''] ? { joined: year, contractEnd: year + 1 } : {}) }); state.players[id] = p; noteJoined(state, p); });
      const fee = regionFee(state) * (state.youthRegions?.length ?? 0);
      if (fee) { c.balance -= fee; state.ledger.expenses.staff += fee; }
      addMessage(state, { category: 'youth', from: 'Head of youth development', subject: 'Youth intake has arrived', body: [`${joined.length} new players join the U18s: ${joined.map((p) => `${pName(p)} (${p.pos})`).join(', ')}.`, ...(fee ? [`Our youth scouting abroad cost ${Math.round(fee / 1e5) / 10}M this year.`] : []), 'Keep an eye on their development in the Academy.'] });
      return;
    }
    const n = rng.int(3, 5);
    const names: string[] = [];
    for (let i = 0; i < n; i++) {
      const pos = rng.pick(['GK', 'CB', 'LB', 'RB', 'DM', 'CM', 'AM', 'LW', 'RW', 'ST'] as const);
      const pa = clamp(Math.round(rng.normal(115 + c.reputation * 0.35 + (c.id === state.userClubId ? youthPotentialBonus(state) + youthFacilityBonus(state) + youthIntakeBonus(state) : 0), 20)), 70, 195);
      const p = makePlayer(rng, { id: `p${state.nextId++}`, clubId: c.id, pos, ca: rng.int(40, 70), pa, age: rng.int(15, 16), squad: 'U18', number: freeNumber(state, c.id), year, reputation: c.reputation, country: c.country });
      state.players[p.id] = p; noteJoined(state, p); names.push(`${pName(p)} (${p.pos})`);
    }
    if (c.id === state.userClubId) addMessage(state, { category: 'youth', from: 'Head of youth development', subject: 'Youth intake has arrived', body: [`${n} new players join the U18s: ${names.join(', ')}.`, 'Keep an eye on their development in the Academy.'] });
  }
}

/** Youth → first team: professional contract, so stars change from silver to gold. */
export function promote(state: GameState, playerId: string, notify = true) {
  const p = state.players[playerId];
  if (!p || p.squad === 'First team') return;
  p.squad = 'First team'; p.contractType = 'full-time';
  p.wage = wageFor(p.ability, state.clubs[p.clubId].reputation);
  p.contractEnd = contractSeasonYear(state, p.clubId) + 3;
  if (notify) addMessage(state, { category: 'youth', from: 'Head of youth development', subject: `${pName(p)} promoted to the first team`, body: [`${pName(p)} has signed a professional contract until ${seasonLabel(p.contractEnd)} and joins the senior squad.`] });
}

/** Stars compare players with first-teamers in the user's division. */
export function leagueScale(state: GameState) {
  const l = state.clubs[state.userClubId]?.league;
  const cas = Object.values(state.players).filter((p) => p.squad === 'First team' && state.clubs[p.clubId]?.league === l).map((p) => p.ability);
  return { low: Math.min(...cas), high: Math.max(...cas) };
}
export function youthScale() { return { low: 35, high: 140 }; }

export function setAutoRotate(state: GameState, on: boolean) { state.autoRotate = on; }
export function setInstructions(state: GameState, change: Partial<Instructions>) { saveActive(state, { instr: change }); }

export function setTactics(state: GameState, formation: Formation, lineup: string[]) {
  if (formation !== state.formation) saveActive(state, { formation });
  state.formation = formation;
  state.lineup = repairTacticXi(formation,lineup,squadOf(state,state.userClubId));
  snapshotTacticSelection(state);
}
/** Sets (or, with none, clears) a separate shape without the ball for the active tactic. */
export function setDefFormation(state: GameState, f: Formation | null) { saveActive(state, { defFormation: f }); }

/** Changes the role and duty in one slot of the active tactic. */
export function setRole(state: GameState, index: number, role: SlotRole) {
  const roles = fixRoles(state.formation, state.roles);
  roles[index] = role;
  saveActive(state, { roles });
}
/** Switches the tactic and restores its own saved starting eleven. */
export function useTactic(state: GameState, index: number) { switchTactic(state,index); }
/** Replaces the active tactic with a style preset. */
export function applyPreset(state: GameState, presetId: string) { loadPreset(state,presetId); }

export function bestLineup(state: GameState, formation: Formation = state.formation) {
  return pickLineup(squadOf(state, state.userClubId), formation);
}

/** Fills fields added after v0.2 so older saves keep working. (v1 saves can't be converted: see store.ts.) */
export function migrate(state: GameState): GameState {
  if (!state.world.rivalries && state.world.source === 'real') state.world.rivalries = REAL_RIVALRIES.filter((r) => state.clubs[r.a] && state.clubs[r.b]);
  if (!state.world.referees && state.world.source === 'real') state.world.referees = REAL_REFEREES;
  if (state.world.source !== 'builtin') reserveNames(Object.values(state.players).filter((p) => !p.filler && !p.id.startsWith('nt-')).map((p) => p.name));
  for (const p of Object.values(state.players)) if (p.nationality && p.nationality.length > 3) p.nationality = nationCode(p.nationality) ?? p.nationality;
  state.knowledge ??= {}; state.scouting ??= []; state.shortlist ??= []; state.transferListed ??= [];
  state.bids ??= []; state.negotiations ??= {}; state.installments ??= [];
  // Older hot-seat saves stored each inactive manager's obligations separately.
  for (const h of state.hotSeat?.humans ?? []) {
    if (h.ctx?.installments) { state.installments.push(...h.ctx.installments); delete h.ctx.installments; }
  }
  state.training ??= defaultTraining(); state.ledger ??= emptyLedger(); state.autoRotate ??= true;
  career(state);
  profileOf(state);
  if (!state.staff) initStaff(state, createRng(state.rngState ^ 0x5eed));
  forEachHuman(state,()=>{ensureStaffContracts(state);ensureSpecialistMarket(state);});
  managers(state);
  ensureFamiliarity(state);
  if (!state.predictions) withSquadIndex(state, () => makePredictions(state));
  return state;
}

export function markRead(state: GameState, id: string) { const m = state.inbox.find((x) => x.id === id); if (m) m.unread = false; }

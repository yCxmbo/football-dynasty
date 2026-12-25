/* Two managers, one save (hot-seat). The engine is written for one manager: everything personal to you (your club,
   inbox, tactics, staff, finances ledger, career...) lives on the root of the game state. With a second manager,
   the one whose turn it isn't keeps those fields in `humans[i].ctx`, and swapping turns moves them in and out.
   Each day the parts that concern a manager (messages, bids for their players, their match, the board) run once
   for each of them, with that manager swapped in; the rest of the world runs once. Neither club is ever run by
   the computer: no computer bids or signings from them, no computer line-ups, no sacking of their managers. */
import type { GameState } from './types';

/** Everything personal to a manager. The rest of the state is the shared world. */
export const USER_KEYS = [
  'userClubId', 'managerName', 'nationalJob', 'managerStyle', 'styleChanged', 'friendlyOffers', 'preseason', 'friendlyFees', 'derbyWins',
  'tactics', 'familiarity', 'vision', 'mentoring', 'talks', 'playerTrust', 'playerTrustDate', 'managerUnrest', 'lastComplaintResponse', 'matchPrep', 'fans', 'agents', 'rivals', 'matchPricing', 'youthLeagues', 'deadline',
  'scenario', 'sponsors', 'loans', 'guide', 'prefs', 'simStop', 'legends', 'youth', 'youthRegions', 'routines', 'affiliates', 'network', 'press',
  'course', 'reviews', 'savedSearches', 'managerProfile', 'clauses', 'injuryLog', 'medicalPlans', 'meeting', 'defFormation', 'roles', 'instructions', 'setPieces',
  'achievements', 'summer', 'promises', 'staff', 'coachingPlan', 'staffDevelopment', 'staffReviews', 'staffPool', 'recruitmentScouts', 'specialistMarket', 'directorRecruitment', 'recruitmentMeetingPlan', 'staffOffice', 'staffTalks', 'career', 'inbox', 'lineup', 'autoRotate', 'formation', 'manager', 'knowledge', 'scoutingIntel',
  'scouting', 'playerObservations', 'shortlist', 'transferListed', 'bids', 'negotiations', 'training', 'ledger', 'lastLedger', 'lastUserFixtureId', 'inHouse', 'stories', 'playerGoals', 'contests', 'lateShows', 'rotationKeep', 'leaders', 'fansAbroad', 'tourLag',
] as const satisfies ReadonlyArray<keyof GameState>;
export type UserKey = (typeof USER_KEYS)[number];
export type ManagerCtx = Partial<Pick<GameState, UserKey>> & { /** Legacy saves only; migrate into shared world obligations. */ installments?: GameState['installments'] };

/** A human manager: their club and name, and (while it isn't their turn) their own state. */
export interface Human { clubId: string; managerName: string; ctx?: ManagerCtx }
/** Hot-seat play: both managers, whose turn it is, and who has finished today's turn. */
export interface HotSeat { humans: Human[]; active: number; done: number[] }

export const hotSeat = (s: GameState) => (s.hotSeat && s.hotSeat.humans.length > 1 ? s.hotSeat : undefined);
/** A club a person runs (the manager whose turn it is, or the other one). */
export const isHuman = (s: GameState, clubId: string | undefined) => !!clubId && (clubId === s.userClubId || !!hotSeat(s)?.humans.some((h) => h.clubId === clubId));
/** The other manager's saved state, when this club is theirs. */
export function otherCtx(s: GameState, clubId: string): ManagerCtx | undefined {
  const hs = hotSeat(s);
  if (!hs || clubId === s.userClubId) return undefined;
  return hs.humans.find((h, i) => i !== hs.active && h.clubId === clubId)?.ctx;
}

function take(s: GameState): ManagerCtx {
  const ctx: Record<string, unknown> = {};
  const root = s as unknown as Record<string, unknown>;
  for (const k of USER_KEYS) { if (k in root) ctx[k] = root[k]; delete root[k]; }
  return ctx as ManagerCtx;
}
function put(s: GameState, ctx: ManagerCtx) {
  const root = s as unknown as Record<string, unknown>;
  for (const k of USER_KEYS) delete root[k];
  for (const [k, v] of Object.entries(ctx)) if (v !== undefined && k !== 'installments') root[k] = v;
}

/** Makes manager i the one the engine sees. */
export function swapTo(s: GameState, i: number) {
  const hs = hotSeat(s);
  if (!hs || hs.active === i || !hs.humans[i]) return;
  const cur = hs.humans[hs.active];
  cur.ctx = take(s);
  cur.clubId = cur.ctx.userClubId!; cur.managerName = cur.ctx.managerName!;
  put(s, hs.humans[i].ctx!);
  delete hs.humans[i].ctx;
  hs.active = i;
}

/** Runs fn once for each manager (just once, as now, with one manager), then puts the first one back. */
export function forEachHuman(s: GameState, fn: (i: number) => void) {
  const hs = hotSeat(s);
  if (!hs) { fn(0); return; }
  const start = hs.active;
  const order = [start, ...hs.humans.map((_, i) => i).filter((i) => i !== start)];
  try { for (const i of order) { swapTo(s, i); fn(i); } } finally { swapTo(s, start); }
}

/** Runs fn with the manager of this club swapped in, if it's the other manager's club. */
export function asClub<T>(s: GameState, clubId: string, fn: () => T): T {
  const hs = hotSeat(s);
  const i = hs && clubId !== s.userClubId ? hs.humans.findIndex((h) => h.clubId === clubId) : -1;
  if (!hs || i < 0) return fn();
  const start = hs.active;
  try { swapTo(s, i); return fn(); } finally { swapTo(s, start); }
}

/** Adds a second manager at another club. Their personal state starts like a new career's. */
export function addSecondManager(s: GameState, clubId: string, managerName: string, fresh: ManagerCtx) {
  if (!s.clubs[clubId] || clubId === s.userClubId) throw new Error('Pick a different club');
  if (hotSeat(s)) throw new Error('There are already two managers');
  s.hotSeat = { humans: [{ clubId: s.userClubId, managerName: s.managerName }, { clubId, managerName, ctx: { ...fresh, userClubId: clubId, managerName } }], active: 0, done: [] };
}

/** Removes the other manager: their club goes back to the computer. */
export function removeSecondManager(s: GameState) {
  const hs = hotSeat(s);
  if (!hs) return;
  s.hotSeat = undefined;
}

/** Ends the current manager's turn. Returns true when everyone has played today (time to advance the day). */
export function endTurn(s: GameState): boolean {
  const hs = hotSeat(s);
  if (!hs) return true;
  if (!hs.done.includes(hs.active)) hs.done.push(hs.active);
  const next = hs.humans.findIndex((_, i) => !hs.done.includes(i));
  if (next < 0) return true;
  swapTo(s, next);
  return false;
}
/** After the day has moved on: the first manager starts the new day (or the one a sim stopped for). */
export function newTurns(s: GameState, first = 0) {
  const hs = hotSeat(s);
  if (!hs) return;
  hs.done = [];
  swapTo(s, first);
}
/** After a sim: the manager whose message stopped it, if any. */
export function stoppedFor(s: GameState): number {
  const hs = hotSeat(s);
  if (!hs) return 0;
  let found = 0;
  forEachHuman(s, (i) => { if (s.simStop) found = i; });
  return found;
}

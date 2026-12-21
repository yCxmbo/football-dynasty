/* Squad lookups. Inside withSquadIndex an index makes them fast; otherwise they scan all players.
   The index stays correct while players change: entries that left a club are dropped on lookup, code that adds
   a player to a club calls noteJoined, and code that removes a player from the game calls removePlayer (both
   keep it up to date even between calls).
   It is kept for each game state, so a sim day after day doesn't rebuild it; a new state (a loaded save, or a
   copy the screens make) builds its own. */
import type { GameState, Player } from './types';
import { recordPlayerMove } from './player-adaptation';
import { recordCommunicationMove } from './player-communication';

let active: { state: GameState; byClub: Map<string, Player[]> } | null = null;
const kept = new WeakMap<GameState, { players: GameState['players']; byClub: Map<string, Player[]> }>();

export function withSquadIndex<T>(state: GameState, fn: () => T): T {
  if (active && active.state === state) return fn(); // already indexed: reuse it
  let k = kept.get(state);
  if (!k || k.players !== state.players) {
    const byClub = new Map<string, Player[]>();
    for (const id in state.players) {
      const p = state.players[id];
      const list = byClub.get(p.clubId);
      if (list) list.push(p); else byClub.set(p.clubId, [p]);
    }
    k = { players: state.players, byClub };
    kept.set(state, k);
  }
  const byClub = k.byClub;
  const prev = active;
  active = { state, byClub };
  try { return fn(); } finally { active = prev; }
}

export function squadOf(state: GameState, clubId: string): Player[] {
  const idx = active;
  if (idx && idx.state === state) {
    const list = idx.byClub.get(clubId);
    if (!list) return [];
    if (list.some((p) => p.clubId !== clubId)) {
      const fresh = list.filter((p, i) => p.clubId === clubId && list.indexOf(p) === i);
      idx.byClub.set(clubId, fresh);
      return fresh;
    }
    return list;
  }
  return Object.values(state.players).filter((p) => p.clubId === clubId);
}

/** Every player in the game, once each (through the index when there is one: walking a few hundred arrays is much
    quicker than walking an object with thousands of keys). */
export function forEachPlayer(state: GameState, fn: (p: Player) => void) {
  const idx = active;
  if (idx && idx.state === state) {
    for (const [clubId, list] of idx.byClub) for (let i = 0; i < list.length; i++) { const p = list[i]; if (p.clubId === clubId) fn(p); }
    return;
  }
  for (const id in state.players) fn(state.players[id]);
}

export const wageBillOf = (s: GameState, clubId: string) => squadOf(s, clubId).reduce((a, p) => a + p.wage, 0);

/** Removes a player from the game (retired, released for good, or too old for the youth teams). */
export function removePlayer(state: GameState, p: Player) {
  delete state.players[p.id];
  const k = kept.get(state);
  if (!k || k.players !== state.players) return;
  const list = k.byClub.get(p.clubId);
  const i = list ? list.indexOf(p) : -1;
  if (list && i >= 0) list.splice(i, 1);
}

/** Call after a player is created at, or moves to, a club (state.players[p.id] and p.clubId already set). */
export function noteJoined(state: GameState, p: Player, previousClubId?: string, returning = false) {
  if (previousClubId !== undefined) {
    recordPlayerMove(state, p, previousClubId, returning);
    recordCommunicationMove(state, p, previousClubId);
  }
  else if (state.experimentalIndependentRollover && !state.clubs[p.clubId]) {
    delete p.adaptation;
    if (p.communication) delete p.communication.course;
  }
  const k = kept.get(state);
  if (!k || k.players !== state.players) return;
  const list = k.byClub.get(p.clubId);
  if (!list) k.byClub.set(p.clubId, [p]); else if (!list.includes(p)) list.push(p);
}

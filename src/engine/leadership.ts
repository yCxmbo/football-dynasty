/* The captain and set-piece takers. A strong captain lifts the side (more so when it's behind); naming a weak
   or very young one, or stripping a respected leader of the armband, upsets the dressing room. Takers decide
   who steps up for penalties, free kicks and corners; the best available player takes them otherwise. */
import { pName } from './namesakes';
import { squadOf } from './index';
import type { SetPieceTakers } from './live';
import type { GameState, Player } from './types';

const firstTeam = (s: GameState, clubId: string) => squadOf(s, clubId).filter((p) => p.squad === 'First team');
const lead = (p: Player) => p.attributes.Leadership ?? 10;

/** A club's captain: the player wearing the armband, else its best leader. */
export function captainOf(s: GameState, clubId: string): Player | undefined {
  const ft = firstTeam(s, clubId);
  return ft.find((p) => p.captain) ?? ft.slice().sort((a, b) => lead(b) - lead(a) || b.age - a.age)[0];
}

const down = (m: Player['morale']): Player['morale'] => (m === 'high' ? 'ok' : 'low');

/* The leadership group: the captain and up to two vice-captains. Strong leaders (Leadership 14+) calm the
   dressing room and rally it in a bad run; when the captain isn't playing, the first vice on the pitch wears the
   armband. Naming a weak, very young or unhappy vice-captain can rub senior players up the wrong way. */
export const STRONG_LEADER = 14;
/** Your vice-captains (those still at the club). */
export const vicesOf = (s: GameState) => (s.leaders?.vices ?? []).filter((id) => s.players[id]?.clubId === s.userClubId && !s.players[id].captain);
/** Captain and vices, in order. */
export function leaderGroup(s: GameState): Player[] {
  const cap = captainOf(s, s.userClubId);
  return [...(cap ? [cap] : []), ...vicesOf(s).map((id) => s.players[id])];
}
export const strongLeaders = (s: GameState) => leaderGroup(s).filter((p) => lead(p) >= STRONG_LEADER).length;
/** Who wears the armband in a match: the captain if he plays, else the first vice-captain who does. */
export function armbandFor(s: GameState, clubId: string, xi: string[]): string | undefined {
  const cap = captainOf(s, clubId);
  if (clubId !== s.userClubId) return cap?.id;
  return [cap?.id, ...vicesOf(s)].find((id) => id && xi.includes(id)) ?? cap?.id;
}
/** Names your vice-captains (up to two). Returns what the dressing room made of it, or an error. */
export function setViceCaptains(s: GameState, ids: string[]): string {
  const list = [...new Set(ids)].filter(Boolean);
  if (list.length > 2) return 'Two vice-captains at most.';
  for (const id of list) { const p = s.players[id]; if (!p || p.clubId !== s.userClubId || p.squad !== 'First team') return 'Vice-captains must be first-team players at the club.'; if (p.captain) return 'He is already the captain.'; }
  s.leaders = { vices: list };
  const notes: string[] = [];
  for (const id of list) {
    const p = s.players[id];
    if (lead(p) < 10 || p.age < 21 || p.morale === 'low') {
      const senior = firstTeam(s, s.userClubId).filter((x) => x.id !== p.id && !list.includes(x.id) && !x.captain && x.age >= 28).sort((a, b) => lead(b) - lead(a))[0];
      if (senior) { senior.morale = down(senior.morale); notes.push(`${senior.name} feels overlooked: he expected to be asked before ${pName(p)}.`); }
    } else if (p.morale !== 'high') p.morale = 'high';
  }
  return [list.length ? `Vice-captains: ${list.map((id) => s.players[id].name).join(' and ')}.` : 'No vice-captains.', ...notes].join(' ');
}

/** Gives the armband to a player. Returns what the dressing room made of it. */
export function setCaptain(s: GameState, playerId: string): string {
  const p = s.players[playerId];
  if (!p || p.clubId !== s.userClubId) return '';
  const old = firstTeam(s, s.userClubId).find((x) => x.captain);
  if (old?.id === p.id) return `${pName(p)} is already captain.`;
  for (const x of firstTeam(s, s.userClubId)) x.captain = false;
  p.captain = true;
  p.morale = 'high';
  const notes = [`${pName(p)} is the new captain.`];
  if (old && lead(old) >= 14) { old.morale = 'low'; notes.push(`${old.name} is hurt to lose the armband.`); }
  else if (old) notes.push(`${old.name} takes it well.`);
  if (lead(p) < 12 || p.age < 22) {
    const seniors = firstTeam(s, s.userClubId).filter((x) => x.id !== p.id && x.id !== old?.id && x.age >= 28).sort((a, b) => b.value - a.value).slice(0, 2);
    for (const x of seniors) x.morale = down(x.morale);
    if (seniors.length) notes.push(`Senior players question the choice: ${seniors.map((x) => x.name).join(' and ')} are unhappy.`);
  }
  return notes.join(' ');
}

/** Picks (or clears, with no player) your taker for a set piece. */
export function setTaker(s: GameState, kind: keyof SetPieceTakers, playerId?: string) {
  const t = (s.setPieces ??= {});
  if (playerId && s.players[playerId]?.clubId === s.userClubId) t[kind] = playerId; else delete t[kind];
}

/** Your takers, dropping any who have left. */
export function takersOf(s: GameState): SetPieceTakers {
  const t = { ...(s.setPieces ?? {}) };
  for (const k of Object.keys(t) as Array<keyof SetPieceTakers>) if (s.players[t[k]!]?.clubId !== s.userClubId) delete t[k];
  return t;
}

/* The in-game editor: change a player, a club or your own career. Any edit marks the career as edited. */
import { ATTRIBUTE_GROUPS, abilityFromAttributes } from './ratings';
import { valueFor } from './world';
import { noteJoined } from './index';
import { profileOf, type Badge } from './manager';
import { FREE_AGENT, type GameState, type Player } from './types';

export const ALL_ATTRS = [...new Set(Object.values(ATTRIBUTE_GROUPS).flat())] as string[];
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)));

export interface PlayerEdit { name?: string; age?: number; pos?: Player['pos']; potential?: number; wage?: number; contractEnd?: number; clubId?: string; attributes?: Record<string, number> }
/** Applies changes to a player; ability and value are worked out again from the result. */
export function editPlayer(s: GameState, id: string, e: PlayerEdit): string | null {
  const p = s.players[id];
  if (!p) return 'Player not found.';
  if (e.clubId && e.clubId !== FREE_AGENT && !s.clubs[e.clubId]) return 'No such club.';
  if (e.name !== undefined) { if (!e.name.trim()) return 'A player needs a name.'; p.name = e.name.trim().slice(0, 40); }
  if (e.age !== undefined) p.age = clamp(e.age, 15, 45);
  if (e.pos) { p.pos = e.pos; p.positions = { ...p.positions, [e.pos]: 'natural' }; }
  if (e.attributes) for (const [k, v] of Object.entries(e.attributes)) if (ALL_ATTRS.includes(k)) p.attributes[k] = clamp(v, 1, 20);
  p.ability = abilityFromAttributes(p.attributes, p.pos);
  if (e.potential !== undefined) p.potential = clamp(e.potential, 1, 200);
  p.potential = Math.max(p.potential, p.ability);
  if (e.wage !== undefined) p.wage = clamp(e.wage, 0, 5_000_000);
  if (e.contractEnd !== undefined) p.contractEnd = clamp(e.contractEnd, s.year, s.year + 6);
  if (e.clubId && e.clubId !== p.clubId) {
    p.clubId = e.clubId; p.captain = false; p.squad = e.clubId === FREE_AGENT ? 'First team' : p.squad; delete p.loan;
    if (e.clubId !== FREE_AGENT) noteJoined(s, p);
    s.lineup = s.lineup.filter((x) => x !== p.id);
  }
  p.value = valueFor(p.ability, p.potential, p.age);
  s.edited = true;
  return null;
}

export interface ClubEdit { name?: string; short?: string; reputation?: number; balance?: number; transferBudget?: number; wageBudget?: number; stadium?: string }
export function editClub(s: GameState, id: string, e: ClubEdit): string | null {
  const c = s.clubs[id];
  if (!c) return 'Club not found.';
  if (e.name !== undefined) { if (!e.name.trim()) return 'A club needs a name.'; c.name = e.name.trim().slice(0, 40); }
  if (e.short !== undefined) c.short = e.short.trim().slice(0, 4).toUpperCase() || c.short;
  if (e.stadium !== undefined) c.stadium = e.stadium.trim().slice(0, 50) || c.stadium;
  if (e.reputation !== undefined) c.reputation = clamp(e.reputation, 1, 99);
  if (e.balance !== undefined) c.balance = Math.round(e.balance);
  if (e.transferBudget !== undefined) c.transferBudget = Math.max(0, Math.round(e.transferBudget));
  if (e.wageBudget !== undefined) c.wageBudget = Math.max(0, Math.round(e.wageBudget));
  s.edited = true;
  return null;
}

export function editCareer(s: GameState, e: { managerName?: string; badge?: Badge; attrs?: Record<string, number>; trust?: number }): string | null {
  if (e.managerName !== undefined) { if (!e.managerName.trim()) return 'You need a name.'; s.managerName = e.managerName.trim().slice(0, 40); }
  const pr = profileOf(s);
  if (e.badge) pr.badge = e.badge;
  if (e.attrs) for (const [k, v] of Object.entries(e.attrs)) if (k in pr.attrs) (pr.attrs as Record<string, number>)[k] = clamp(v, 1, 20);
  if (e.trust !== undefined && s.career) s.career.trust = clamp(e.trust, 0, 100);
  s.edited = true;
  return null;
}

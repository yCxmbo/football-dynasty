/* Player agents: every player is represented by one of a few dozen agencies (fictional names), fixed by the player
   and the world's seed. Each agency has a style — greedy, loyal, a mover or reasonable — and a relationship with
   you (0–100, starting at 50) that deals, fees, sales and broken promises move. Style and relationship shift wage
   demands, agent fees and asking prices (about ±10% at the extremes); a mover's unsettled client asks to leave
   sooner; and agents you get on with offer you their clients. */
import { justSigned } from './valuation';
import { isHuman } from './humans';
import { createRng } from './rng';
import type { GameState, Player } from './types';

export type AgentStyle = 'greedy' | 'loyal' | 'mover' | 'reasonable';
export interface Agency { id: string; name: string; style: AgentStyle }

const A = ['North', 'Apex', 'Crown', 'Blue', 'Silver', 'Harbour', 'Summit', 'Elite', 'Prime', 'Atlas', 'Meridian', 'Vantage', 'Keystone', 'Lion', 'Orbit', 'Granite'];
const B = ['Sports Management', 'Football Agency', 'Talent Group', 'Athlete Partners', 'Sports Group', 'Representation', 'Football Partners', 'Management'];
const STYLES: AgentStyle[] = ['greedy', 'loyal', 'mover', 'reasonable', 'reasonable'];
const COUNT = 28;
const hash = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

const cache = new Map<number, Agency[]>();
/** The world's agencies (the same for a given seed). */
export function agencies(s: GameState): Agency[] {
  let list = cache.get(s.seed);
  if (!list) {
    const rng = createRng((s.seed ^ 0x61676e74) >>> 0), used = new Set<string>();
    list = [];
    for (let i = 0; i < COUNT; i++) {
      let name = '';
      for (let t = 0; t < 20 && (!name || used.has(name)); t++) name = `${A[rng.int(0, A.length - 1)]} ${B[rng.int(0, B.length - 1)]}`;
      used.add(name);
      list.push({ id: `ag${i}`, name, style: STYLES[rng.int(0, STYLES.length - 1)] });
    }
    cache.set(s.seed, list);
  }
  return list;
}
export const agentOf = (s: GameState, p: Pick<Player, 'id'>): Agency => { const l = agencies(s); return l[hash(p.id + ':' + s.seed) % l.length]; };

export const relationship = (s: GameState, agencyId: string) => s.agents?.[agencyId] ?? 50;
export function adjustRelationship(s: GameState, agencyId: string, by: number) {
  s.agents = { ...(s.agents ?? {}), [agencyId]: Math.max(0, Math.min(100, Math.round(relationship(s, agencyId) + by))) };
}
export const relationWord = (r: number) => (r >= 75 ? 'Close' : r >= 60 ? 'Good' : r >= 40 ? 'Neutral' : r >= 25 ? 'Cool' : 'Hostile');
export const STYLE_LABEL: Record<AgentStyle, string> = { greedy: 'Greedy', loyal: 'Loyal to his clients’ clubs', mover: 'Likes a big move', reasonable: 'Reasonable' };

/** Wage demands: a greedy agent asks more, a loyal one less to stay; a good relationship takes a little off. */
export function agentWageFactor(s: GameState, p: Player, renewing: boolean) {
  const a = agentOf(s, p), rel = relationship(s, a.id);
  const style = a.style === 'greedy' ? 1.06 : a.style === 'reasonable' ? 0.98 : a.style === 'loyal' && renewing ? 0.96 : a.style === 'mover' && renewing ? 1.04 : 1;
  return style * (1 + (50 - rel) / 1000);
}
/** The fee an agent wants for a deal. */
export function agentFeeFactor(s: GameState, p: Player) {
  const a = agentOf(s, p), rel = relationship(s, a.id);
  return (a.style === 'greedy' ? 1.4 : a.style === 'reasonable' ? 0.85 : 1) * (1 + (50 - rel) / 250);
}
/** Asking prices: a mover pushes his client out of the door, a loyal agent backs the club. */
export function agentPriceFactor(s: GameState, p: Player) {
  const a = agentOf(s, p);
  return a.style === 'mover' ? 0.95 : a.style === 'loyal' ? 1.05 : 1;
}
/** How much likelier an unsettled player is to ask to leave. */
export const agentUnrest = (s: GameState, p: Player) => (agentOf(s, p).style === 'mover' ? 1.6 : agentOf(s, p).style === 'loyal' ? 0.6 : 1);

/** A client an agent you get on with offers you (or undefined): one who'd get into your squad, at a fee you could manage. */
export function agentOffer(s: GameState, rng: ReturnType<typeof createRng>): { player: Player; agency: Agency } | undefined {
  const us = s.clubs[s.userClubId];
  const friends = new Set(agencies(s).filter((a) => relationship(s, a.id) >= 60).map((a) => a.id));
  if (!friends.size) return undefined;
  const ft = Object.values(s.players).filter((p) => p.clubId === us.id && p.squad === 'First team').map((p) => p.ability).sort((a, b) => b - a);
  const bar = ft[13] ?? 80;
  const options = Object.values(s.players).filter((p) => !isHuman(s, p.clubId) && s.clubs[p.clubId]?.league && !p.loan && p.squad === 'First team' && p.age >= 18 && p.age <= 30
    && p.ability >= bar && p.ability <= bar + 20 && p.value <= us.transferBudget * 1.2 && !justSigned(s, p) && friends.has(agentOf(s, p).id));
  if (!options.length) return undefined;
  const player = options[rng.int(0, options.length - 1)];
  return { player, agency: agentOf(s, player) };
}

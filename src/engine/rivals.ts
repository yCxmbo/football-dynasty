/* Rival managers: up to three managers you have history with — your derby rivals' managers and those of the clubs
   closest to you in the league — picked each season (and after a change of job). Each has a grudge (0–100): press
   jibes, heavy defeats and derbies raise it, respect lowers it. Before you meet one, the press ask about him; what
   you say nudges his side's motivation for that match (within ±1%), your squad and the fans. */
import { leagueTableOf } from './competitions';
import { managerOf, managers } from './managers';
import type { PressQuestion } from './press';
import { createRng } from './rng';
import type { Fixture, GameState } from './types';

export interface Rival { mgrId: string; grudge: number; w: number; d: number; l: number; reason: 'derby' | 'league' }
export interface RivalsState { year: number; clubId: string; list: Rival[]; /** Motivation for a rival's side in one match. */ edge?: { fixtureId: string; clubId: string; edge: number } }

const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
export const grudgeWord = (g: number) => (g >= 80 ? 'Feud' : g >= 60 ? 'Bad blood' : g >= 35 ? 'Needle' : 'Respect');

/** Your rivals this season, picked afresh at a new season or a new club (grudges with managers who stay carry over). */
export function rivalsOf(s: GameState): RivalsState | undefined {
  const us = s.clubs[s.userClubId];
  if (!us?.league || s.career?.sacked) return s.rivals;
  if (s.rivals && s.rivals.year === s.year && s.rivals.clubId === us.id) return s.rivals;
  const old = new Map((s.rivals?.list ?? []).map((r) => [r.mgrId, r]));
  const picks: Array<{ clubId: string; reason: Rival['reason'] }> = [];
  for (const r of s.world.rivalries ?? []) {
    const other = r.a === us.id ? r.b : r.b === us.id ? r.a : undefined;
    if (other && s.clubs[other] && managerOf(s, other) && !picks.some((p) => p.clubId === other)) picks.push({ clubId: other, reason: 'derby' });
  }
  const t = leagueTableOf(s, us.league), i = Math.max(0, t.findIndex((r) => r.clubId === us.id));
  const near = t.map((r, k) => ({ id: r.clubId, d: Math.abs(k - i) })).filter((x) => x.id !== us.id).sort((a, b) => a.d - b.d || (s.clubs[b.id].reputation - s.clubs[a.id].reputation));
  // early in a season the table means little: closest in reputation instead
  if (t.every((r) => r.p === 0)) near.sort((a, b) => Math.abs(s.clubs[a.id].reputation - us.reputation) - Math.abs(s.clubs[b.id].reputation - us.reputation));
  for (const n of near) { if (picks.length >= 3) break; if (managerOf(s, n.id) && !picks.some((p) => p.clubId === n.id)) picks.push({ clubId: n.id, reason: 'league' }); }
  const list = picks.slice(0, 3).map(({ clubId, reason }) => {
    const m = managerOf(s, clubId)!;
    return old.get(m.id) ?? { mgrId: m.id, grudge: reason === 'derby' ? 45 : 25, w: 0, d: 0, l: 0, reason };
  });
  s.rivals = { year: s.year, clubId: us.id, list };
  return s.rivals;
}

/** The rival managing a club (if he's one of yours). */
export function rivalAt(s: GameState, clubId: string): Rival | undefined {
  const m = managerOf(s, clubId);
  return m ? rivalsOf(s)?.list.find((r) => r.mgrId === m.id) : undefined;
}

/** A press question about the rival you're about to face. Effects are applied by answerRival (press.ts calls it). */
export function rivalQuestion(s: GameState, f: Fixture): PressQuestion | undefined {
  const opp = f.homeId === s.userClubId ? f.awayId : f.homeId, r = rivalAt(s, opp);
  if (!r) return undefined;
  const m = managers(s).all[r.mgrId];
  return { id: 'rival', text: `${m.name} says ${s.clubs[opp].name} have nothing to fear from you. Your response?`, options: [
    { text: `“${m.name} is a fine manager. We respect them.”`, effect: { rival: -8, edge: -0.005, text: 'Respect cools things down: their players have less to prove.' } },
    { text: '“I only talk about my own team.”', effect: { text: 'Nothing for the headlines.' } },
    { text: `“We’ll see who has something to fear on the day.”`, effect: { rival: 12, edge: 0.01, team: 0.2, fans: 2, text: 'The supporters love it and your players are fired up, but you have given their dressing room something to play for.' } },
  ] };
}

/** A press answer about a rival: grudge, and his side's motivation for that match. */
export function answerRival(s: GameState, fixtureId: string, effect: { rival?: number; edge?: number }) {
  const f = s.fixtures.find((x) => x.id === fixtureId);
  if (!f) return;
  const opp = f.homeId === s.userClubId ? f.awayId : f.homeId, r = rivalAt(s, opp);
  if (!r) return;
  if (effect.rival) r.grudge = clamp(r.grudge + effect.rival);
  if (effect.edge) s.rivals!.edge = { fixtureId, clubId: opp, edge: Math.max(-0.005, Math.min(0.01, effect.edge)) };
}

/** His side's extra motivation in this match (1 = none). */
export function rivalEdge(s: GameState, f: Fixture, clubId: string) {
  const e = s.rivals?.edge;
  return e && e.fixtureId === f.id && e.clubId === clubId ? 1 + e.edge : 1;
}

/** After your match against a rival: the record, the grudge, and what he said. Returns a news item and a
    touchline line for the match report when it's bitter. */
export function afterRivalMatch(s: GameState, f: Fixture): { subject: string; body: string[]; touchline?: string } | undefined {
  if (!f.result) return undefined;
  const opp = f.homeId === s.userClubId ? f.awayId : f.homeId, r = rivalAt(s, opp);
  if (s.rivals?.edge?.fixtureId === f.id) delete s.rivals.edge;
  if (!r) return undefined;
  const m = managers(s).all[r.mgrId];
  const home = f.homeId === s.userClubId, [h, a] = f.result.score, gf = home ? h : a, ga = home ? a : h;
  const won = f.result.winnerId ? f.result.winnerId === s.userClubId : gf > ga, lost = f.result.winnerId ? f.result.winnerId !== s.userClubId : gf < ga;
  if (won) r.w++; else if (lost) r.l++; else r.d++;
  const margin = Math.abs(gf - ga);
  r.grudge = clamp(r.grudge + (margin >= 3 ? 10 : won || lost ? 4 : 1) + (r.reason === 'derby' ? 4 : 0) - (!won && !lost ? 3 : 0));
  const rng = createRng((s.seed ^ f.id.split('').reduce((x, c) => (x * 31 + c.charCodeAt(0)) >>> 0, 7)) >>> 0);
  const quotes = won
    ? [`“They were lucky today. We’ll remember this.”`, `“Credit to them, but it won’t happen again.”`, `“I’ve nothing to say about their manager.”`]
    : lost ? [`“We showed who the better side is.”`, `“Maybe now he’ll talk less.”`, `“A good day for us. A long one for them.”`]
    : [`“A point is a point. They didn’t want to play.”`, `“Neither side deserved more.”`];
  const quote = quotes[rng.int(0, quotes.length - 1)];
  const touchline = r.grudge >= 60 ? (won ? `${m.name} walks straight down the tunnel without shaking hands.` : lost ? `${m.name} celebrates in front of your bench. Words are exchanged.` : `${m.name} and you exchange the briefest of handshakes.`) : undefined;
  return { subject: `${m.name}: ${quote.replace(/[“”]/g, '').slice(0, 60)}`, body: [`${s.clubs[opp].name}’s manager after the game: ${quote}`, `Your record against him: ${r.w} won, ${r.d} drawn, ${r.l} lost. Relationship: ${grudgeWord(r.grudge).toLowerCase()}.`], touchline };
}

/* Where your matches were played: a territory heatmap (where the ball was, minute by minute), each shot's spot,
   and a pass map (who combined with whom, and each player's average position). The match engine works in events,
   not coordinates, so this is drawn from what happened each minute: the share of the ball, the chances, the
   formation and roles on the pitch, and each player's passing and vision. Like the xG timeline it is worked out
   from the match state, never from the random stream, so recording it never changes a result. */
import { FORMATION_LAYOUT, slotsOf, type Formation } from './match';
import type { ChanceSource, MatchAnalysis } from './types';
import type { LiveMatch, LiveSide } from './live';

export const HEAT_COLS = 6, HEAT_ROWS = 3;

/** A small seeded generator for drawing the flow (separate from the match's own random stream). */
function stream(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hashStr = (str: string) => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return h >>> 0; };
const seedOf = (lm: LiveMatch, salt: number) => (hashStr(lm.home.name + '|' + lm.away.name) ^ Math.imul(lm.minute + 1, 2654435761) ^ Math.imul(salt + 7, 40503)) >>> 0;

/** A shot's spot: metres from the goal line and across (−1 left … 1 right, as the shooting side attacks), and its xG. */
export function shotSpot(lm: LiveMatch, side: 0 | 1, src: ChanceSource, goal: boolean): { x: number; y: number; v: number } {
  const r = stream(seedOf(lm, 100 + side * 13 + (lm.analysis?.chances.length ?? 0)));
  let x: number, y: number;
  if (src === 'penalty') { x = 11; y = 0; }
  else if (src === 'corner') { x = 4 + r() * 9; y = (r() - 0.5) * 0.7; }
  else if (src === 'free kick') { x = 17 + r() * 13; y = (r() - 0.5) * 1.1; }
  else if (src === 'counter') { x = 7 + r() * 12; y = (r() - 0.5) * 0.9; }
  else { x = 6 + Math.pow(r(), 1.4) * 22; y = (r() - 0.5) * 1.3; }
  if (goal && src !== 'penalty') x *= 0.75; // goals come from closer in
  // a rough xG from the spot: distance and angle
  const v = src === 'penalty' ? 0.76 : Math.max(0.02, Math.min(0.7, 0.9 * Math.exp(-x / 8) * (1 - Math.abs(y) * 0.45)));
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 100) / 100, v: Math.round(v * 100) / 100 };
}

/** Where a player stands on the pitch, as the home side attacks: length 0 (home goal) … 1 (away goal), width 0 … 1 (home's left to right). */
function spotOf(s: LiveSide, i: number, side: 0 | 1, forward: number): [number, number] {
  const xy = FORMATION_LAYOUT[s.formation as Formation]?.[i] ?? [50, 50];
  const along = Math.min(0.97, Math.max(0.03, (100 - xy[1]) / 100 + forward));
  const across = xy[0] / 100;
  return side === 0 ? [along, across] : [1 - along, 1 - across];
}

/** Called once a minute in your matches (after the minute's chances). */
export function noteFlow(lm: LiveMatch, k: number) {
  const a = lm.analysis;
  if (!a) return;
  // running totals live in the analysis itself, so a match resumed from a save carries on
  const f = (a.flow ??= { poss: 0, nodes: [{}, {}], pairs: [{}, {}] });
  const homeShare = Math.min(0.85, Math.max(0.15, (lm.stats.possession - f.poss) / Math.max(1, k) / 100));
  f.poss = lm.stats.possession;
  const r = stream(seedOf(lm, 1));
  const side: 0 | 1 = r() < homeShare ? 0 : 1;
  const s = side === 0 ? lm.home : lm.away;
  const slots = slotsOf(s.formation as Formation);
  const on = s.xi.map((id, i) => (id ? { id, i } : null)).filter((x): x is { id: string; i: number } => !!x);
  // a chance this minute pushes the side forward
  const xg = a.xg, prev = xg[xg.length - 2] ?? [0, 0], now = xg[xg.length - 1] ?? [0, 0];
  const threat = Math.min(1, (now[side] - prev[side]) * 6);
  const push = 0.04 + threat * 0.18 + (s.instr?.mentality === 'attacking' || s.instr?.mentality === 'very attacking' ? 0.04 : s.instr?.mentality === 'defensive' || s.instr?.mentality === 'very defensive' ? -0.04 : 0);
  // average positions: everyone on the pitch, for every minute (in possession a little higher)
  for (const sd of [0, 1] as const) {
    const ss = sd === 0 ? lm.home : lm.away;
    ss.xi.forEach((id, i) => {
      if (!id) return;
      const [x, y] = spotOf(ss, i, sd, sd === side ? push : -0.03);
      const m = (f.nodes[sd][id] ??= { x: 0, y: 0, t: 0, n: lm.players[id]?.name ?? id });
      m.x = Math.round((m.x + x) * 1000) / 1000; m.y = Math.round((m.y + y) * 1000) / 1000; m.t++;
    });
  }
  // a move: two to four passes between nearby players, the better passers more involved
  const weight = (id: string) => { const p = lm.players[id]; return 4 + (p?.attrs.Passing ?? 10) + (p?.attrs.Composure ?? 10) * 0.5; };
  const pick = (from: { id: string; i: number } | null, list: Array<{ id: string; i: number }>) => {
    const fromXY = from ? FORMATION_LAYOUT[s.formation as Formation]?.[from.i] ?? [50, 50] : null;
    const ws = list.map((c) => {
      if (slots[c.i] === 'GK' && from) return 0.3;
      const xy = FORMATION_LAYOUT[s.formation as Formation]?.[c.i] ?? [50, 50];
      const d = fromXY ? Math.hypot(xy[0] - fromXY[0], xy[1] - fromXY[1]) : 30;
      return weight(c.id) / (1 + (d / 22) ** 2) * (s.instr?.passing === 'direct' && fromXY && xy[1] < fromXY[1] - 20 ? 1.6 : 1);
    });
    let t = r() * ws.reduce((x, y) => x + y, 0);
    for (let j = 0; j < list.length; j++) { t -= ws[j]; if (t <= 0) return list[j]; }
    return list[list.length - 1];
  };
  const moves = s.instr?.passing === 'short' ? 4 : s.instr?.passing === 'direct' ? 2 : 3;
  let cur = on.length ? pick(null, on.filter((c) => slots[c.i] !== 'GK')) : null;
  let last = cur;
  for (let j = 0; j < moves && cur; j++) {
    const next = pick(cur, on.filter((c) => c.id !== cur!.id));
    if (!next) break;
    const name = (id: string) => lm.players[id]?.name ?? id;
    const key = [name(cur.id), name(next.id)].sort().join('|');
    f.pairs[side][key] = (f.pairs[side][key] ?? 0) + 1;
    last = cur = next;
  }
  // the ball, where the move ended
  if (last) {
    const [x, y] = spotOf(s, last.i, side, push);
    const col = Math.min(HEAT_COLS - 1, Math.floor(x * HEAT_COLS)), row = Math.min(HEAT_ROWS - 1, Math.floor(y * HEAT_ROWS));
    (a.heat ??= Array(HEAT_COLS * HEAT_ROWS).fill(0))[row * HEAT_COLS + col] += k;
  }
}

export interface PassMap { nodes: Array<{ n: string; x: number; y: number; t: number }>; links: Array<[string, string, number]> }
/** One side's pass map: average positions (length, width as the home side attacks) and the most frequent combinations. */
export function passMap(a: MatchAnalysis, side: 0 | 1): PassMap | undefined {
  const f = a.flow;
  if (!f) return undefined;
  const nodes = Object.values(f.nodes[side]).filter((m) => m.t >= 10).sort((x, y) => y.t - x.t).slice(0, 14)
    .map((m) => ({ n: m.n, x: m.x / m.t, y: m.y / m.t, t: m.t }));
  const names = new Set(nodes.map((m) => m.n));
  const links = Object.entries(f.pairs[side]).map(([k, n]) => { const [p, q] = k.split('|'); return [p, q, n] as [string, string, number]; })
    .filter(([p, q]) => names.has(p) && names.has(q)).sort((x, y) => y[2] - x[2]).slice(0, 16);
  return { nodes, links };
}

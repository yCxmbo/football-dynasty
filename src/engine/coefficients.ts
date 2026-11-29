/* Country rankings: each country's clubs earn points in continental competitions (2 a win, 1 a draw, 1 for each
   knockout round reached, 4 more for the trophy), averaged over the clubs it entered. The last five seasons add up
   to a coefficient. At the season's turn, places in each top continental competition follow the ranking: the
   existing set of places is handed out again in coefficient order, one place moving a season at most, so a
   country climbs or slips gradually. Two-country regions with equal places never change. */
import { compInfo } from './competitions';
import type { GameState } from './types';

export const SEASONS = 5;
const KO_ROUNDS = ['Knockout play-off', 'Round of 32', 'Round of 16', 'Quarter-final', 'Semi-final', 'Final'];

/** A believable past for a new world: earlier seasons in line with today's places (relative to the most any country
    in the region has), close to what clubs really earn, so the order holds unless a country has a real run of form. */
const seedValue = (places: number, most: number) => Math.round((8 + 8 * (places / most)) * 10) / 10;

export interface CoefMove { comp: string; up: string; down: string; season: number }

/** Every country with places in a rank-1 competition, and its places there. */
export function rankedRegions(s: GameState) {
  return s.world.continental.filter((k) => k.rank === 1).map((k) => ({ def: k, countries: Object.keys(k.places) }));
}

export function ensureCoefficients(s: GameState) {
  if (s.coefficients) return s.coefficients;
  const out: Record<string, number[]> = {};
  for (const { def } of rankedRegions(s)) {
    const most = Math.max(...Object.values(def.places));
    for (const [c, n] of Object.entries(def.places)) out[c] = Array(SEASONS - 1).fill(seedValue(n, most));
  }
  return (s.coefficients = out);
}

export const total = (h: number[] | undefined) => Math.round((h ?? []).slice(-SEASONS).reduce((a, x) => a + x, 0) * 10) / 10;

/** This season's points per country, from the continental fixtures played and how far each club went. */
export function seasonPoints(s: GameState): Record<string, number> {
  const pts: Record<string, number> = {}, clubs: Record<string, Set<string>> = {};
  const credit = (clubId: string, n: number) => { const c = s.clubs[clubId]?.country; if (c) pts[c] = (pts[c] ?? 0) + n; };
  for (const f of s.fixtures) {
    if (!f.result || compInfo(s, f.comp)?.kind !== 'continental') continue;
    for (const id of [f.homeId, f.awayId]) { const c = s.clubs[id]?.country; if (c) (clubs[c] ??= new Set()).add(id); }
    const [home, away] = f.result.score;
    if (home > away) credit(f.homeId, 2); else if (away > home) credit(f.awayId, 2); else { credit(f.homeId, 1); credit(f.awayId, 1); }
  }
  for (const comp of Object.values(s.comps).filter((c) => c.kind === 'continental')) {
    const cup = s.cups[comp.id];
    if (!cup) continue;
    const have = KO_ROUNDS.filter((k) => comp.rounds?.includes(k)); // the knockout rounds this competition has
    for (const id of new Set(s.fixtures.filter((f) => f.comp === comp.id).flatMap((f) => [f.homeId, f.awayId]))) {
      const out = cup.winner === id ? 'Winners' : cup.exits[id];
      const got = out === 'Winners' ? have.length + 4 : out ? have.filter((k) => KO_ROUNDS.indexOf(k) <= KO_ROUNDS.indexOf(out)).length : 0;
      if (got) credit(id, got);
    }
  }
  const out: Record<string, number> = {};
  for (const [c, set] of Object.entries(clubs)) out[c] = Math.round(((pts[c] ?? 0) / set.size) * 10) / 10;
  return out;
}

/** Countries in a region, best coefficient first (ties: more places now, then name). */
export function ranking(s: GameState, countries: string[], places: Record<string, number>) {
  const co = ensureCoefficients(s);
  return [...countries].sort((a, b) => total(co[b]) - total(co[a]) || (places[b] ?? 0) - (places[a] ?? 0) || a.localeCompare(b));
}

/** At the season's turn, before next season's qualifiers: records the season and moves at most one place in each
    top competition. Returns the moves (for news). */
export function updateCoefficients(s: GameState): CoefMove[] {
  const co = ensureCoefficients(s);
  const pts = seasonPoints(s);
  for (const { countries } of rankedRegions(s)) for (const c of countries) co[c] = [...(co[c] ?? []), pts[c] ?? 0].slice(-SEASONS);
  const moves: CoefMove[] = [];
  for (const { def, countries } of rankedRegions(s)) {
    const order = ranking(s, countries, def.places);
    const deserved = countries.map((c) => def.places[c]).sort((a, b) => b - a);
    const gap = (c: string) => deserved[order.indexOf(c)] - def.places[c]; // > 0: owed a place
    // the best-ranked country owed more swaps with the lowest-ranked one on the next level up that it has passed:
    // the set of places stays exactly the same, only who holds them changes
    const up = order.find((c) => gap(c) > 0);
    if (!up) continue;
    const level = Math.min(...deserved.filter((n) => n > def.places[up]));
    const down = [...order].reverse().find((c) => def.places[c] === level && order.indexOf(c) > order.indexOf(up));
    if (!down) continue;
    def.places[down] = def.places[up]; def.places[up] = level;
    moves.push({ comp: def.id, up, down, season: s.year });
  }
  s.coefMoves = moves;
  return moves;
}

/** Regions where places can actually move: three or more countries, or unequal places. */
export const movableRegions = (s: GameState) => rankedRegions(s).filter(({ def, countries }) => countries.length >= 3 || new Set(Object.values(def.places)).size > 1);

/** ▲ / ▼ for a country after the latest season's turn. */
export function movement(s: GameState, country: string): 'up' | 'down' | undefined {
  const m = (s.coefMoves ?? []).find((x) => x.up === country || x.down === country);
  return m ? (m.up === country ? 'up' : 'down') : undefined;
}

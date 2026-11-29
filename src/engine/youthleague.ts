/* Youth and reserve leagues: an U21 League and an U18 League among the clubs in your league. A single round robin
   each, one round after each league weekend, results drawn quickly from each side's strength (no
   minute-by-minute match). Playing time helps a youngster develop; a season with no games holds him back a little. */
import { currentWeek } from './competitions';
import { squadOf } from './index';
import { createRng } from './rng';
import type { GameState, Player, Squad } from './types';

export type YouthLevel = 'U21' | 'U18';
export interface YouthResult { level: YouthLevel; round: number; home: string; away: string; hg: number; ag: number; scorers: string[] }
export interface YouthLeague { level: YouthLevel; rounds: Array<Array<[string, string]>>; results: YouthResult[]; played: number }
export interface YouthState { year: number; leagueId: string; leagues: Record<YouthLevel, YouthLeague>; stats: Record<string, { apps: number; goals: number }> }
export interface YouthRow { clubId: string; p: number; w: number; d: number; l: number; gf: number; ga: number; pts: number }

const LEVELS: YouthLevel[] = ['U21', 'U18'];
const hash = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

function roundRobin(ids: string[]): Array<Array<[string, string]>> {
  const list = [...ids];
  if (list.length % 2) list.push('');
  const n = list.length, out: Array<Array<[string, string]>> = [];
  for (let r = 0; r < n - 1; r++) {
    const pairs: Array<[string, string]> = [];
    for (let i = 0; i < n / 2; i++) {
      const a = list[i], b = list[n - 1 - i];
      if (a && b) pairs.push(r % 2 ? [b, a] : [a, b]);
    }
    out.push(pairs);
    list.splice(1, 0, list.pop()!);
  }
  return out;
}

/** The clubs in your league, and fresh youth leagues among them for this season. */
export function buildYouth(s: GameState): YouthState | undefined {
  const lg = s.clubs[s.userClubId]?.league;
  if (!lg) return undefined;
  const clubs = Object.values(s.clubs).filter((c) => c.league === lg).map((c) => c.id).sort();
  if (clubs.length < 4) return undefined;
  const leagues = Object.fromEntries(LEVELS.map((level) => [level, { level, rounds: roundRobin(clubs), results: [], played: 0 }])) as unknown as Record<YouthLevel, YouthLeague>;
  return { year: s.year, leagueId: lg, leagues, stats: {} };
}

/** Your youth leagues this season (built when missing, at a new season, or after a change of league). */
export function youthOf(s: GameState): YouthState | undefined {
  const lg = s.clubs[s.userClubId]?.league;
  if (!s.youthLeagues || s.youthLeagues.year !== s.year || s.youthLeagues.leagueId !== lg) s.youthLeagues = buildYouth(s);
  return s.youthLeagues;
}

/** Who plays: the best eleven available in that squad. */
function eleven(s: GameState, clubId: string, level: Squad): Player[] {
  return squadOf(s, clubId).filter((p) => p.squad === level && p.injuredFor <= 0 && !p.loan).sort((a, b) => b.ability - a.ability).slice(0, 11);
}
/** A side's strength: its eleven's average, with a gap for every missing player. */
function strength(side: Player[]) {
  if (!side.length) return 30;
  return (side.reduce((a, p) => a + p.ability, 0) / side.length) * Math.min(1, 0.55 + side.length * 0.041);
}
function poisson(rng: ReturnType<typeof createRng>, lambda: number) {
  const l = Math.exp(-lambda); let k = 0, p = 1;
  do { k++; p *= rng.next(); } while (p > l && k < 12);
  return k - 1;
}
const SCORE_WEIGHT: Partial<Record<Player['pos'], number>> = { ST: 5, LW: 3, RW: 3, AM: 3, CM: 1.5, DM: 0.7, LB: 0.5, RB: 0.5, CB: 0.4 };
function scorer(rng: ReturnType<typeof createRng>, side: Player[]) {
  const pool = side.filter((p) => p.pos !== 'GK');
  if (!pool.length) return undefined;
  const w = pool.map((p) => (SCORE_WEIGHT[p.pos] ?? 1) * (0.5 + (p.attributes.Finishing ?? 10) / 20));
  let r = rng.next() * w.reduce((a, x) => a + x, 0);
  for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i]; }
  return pool[pool.length - 1];
}

/** Plays the next round of each youth league. */
export function playYouthRound(s: GameState) {
  const y = youthOf(s);
  if (!y) return [] as YouthResult[];
  const mine: YouthResult[] = [];
  for (const level of LEVELS) {
    const lg = y.leagues[level];
    if (lg.played >= lg.rounds.length) continue;
    const round = lg.played + 1;
    for (const [home, away] of lg.rounds[lg.played]) {
      const rng = createRng((s.seed ^ hash(`${s.year}${level}${round}${home}`)) >>> 0);
      const H = eleven(s, home, level), A = eleven(s, away, level);
      const diff = (strength(H) - strength(A)) / 22;
      const hg = poisson(rng, Math.min(4, Math.max(0.2, 1.5 * Math.exp(diff)))), ag = poisson(rng, Math.min(4, Math.max(0.2, 1.15 * Math.exp(-diff))));
      const scorers: string[] = [];
      for (let i = 0; i < hg; i++) { const p = scorer(rng, H); if (p) scorers.push(p.id); }
      for (let i = 0; i < ag; i++) { const p = scorer(rng, A); if (p) scorers.push(p.id); }
      for (const p of [...H, ...A]) (y.stats[p.id] ??= { apps: 0, goals: 0 }).apps++;
      for (const id of scorers) (y.stats[id] ??= { apps: 0, goals: 0 }).goals++;
      const r: YouthResult = { level, round, home, away, hg, ag, scorers };
      lg.results.push(r);
      if (home === s.userClubId || away === s.userClubId) mine.push(r);
    }
    lg.played++;
  }
  return mine;
}

/** A youth league table. */
export function youthTable(y: YouthState, level: YouthLevel): YouthRow[] {
  const rows: Record<string, YouthRow> = {};
  const row = (id: string) => (rows[id] ??= { clubId: id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 });
  for (const r of y.leagues[level].rounds.flat()) { row(r[0]); row(r[1]); }
  for (const r of y.leagues[level].results) {
    const h = row(r.home), a = row(r.away);
    h.p++; a.p++; h.gf += r.hg; h.ga += r.ag; a.gf += r.ag; a.ga += r.hg;
    if (r.hg > r.ag) { h.w++; a.l++; h.pts += 3; } else if (r.hg < r.ag) { a.w++; h.l++; a.pts += 3; } else { h.d++; a.d++; h.pts++; a.pts++; }
  }
  return Object.values(rows).sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || a.clubId.localeCompare(b.clubId));
}

/** Each new day in season: the youth leagues play their next round once the league calendar has moved on far enough
    (in practice the day after a league weekend; long sims that skip days still play every round). */
export function youthDay(s: GameState): YouthResult[] {
  const week = currentWeek(s);
  if (week < 1 || week >= 99) return [];
  const y = youthOf(s);
  if (!y) return [];
  const total = y.leagues.U21.rounds.length, W = s.leagueWeeks || 38;
  if (y.leagues.U21.played >= total || (y.leagues.U21.played + 1) * W > (week + 1) * total) return [];
  return playYouthRound(s);
}

/** Development: games help a youngster along; none at all by mid-season hold him back a little. */
export function youthPlayFactor(s: GameState, p: Player) {
  if (p.squad === 'First team' || !s.youthLeagues || s.youthLeagues.year !== s.year) return 1;
  if (!s.youthLeagues.leagues.U21.rounds.flat().some((pair) => pair.includes(p.clubId))) return 1;
  const apps = s.youthLeagues.stats[p.id]?.apps ?? 0;
  if (apps) return 1 + Math.min(0.2, apps * 0.015);
  return s.youthLeagues.leagues.U21.played >= 8 ? 0.92 : 1;
}

/** Youth news for the inbox: your youngsters' hat-tricks, and where your sides finished. */
export function youthNews(s: GameState, results: YouthResult[]): Array<{ subject: string; body: string[] }> {
  const out: Array<{ subject: string; body: string[] }> = [];
  const name = (id: string) => s.clubs[id]?.name ?? id;
  for (const r of results) {
    const counts: Record<string, number> = {};
    for (const id of r.scorers) if (s.players[id]?.clubId === s.userClubId) counts[id] = (counts[id] ?? 0) + 1;
    for (const [id, n] of Object.entries(counts)) if (n >= 3) {
      const ours = r.home === s.userClubId, opp = name(ours ? r.away : r.home);
      out.push({ subject: `${r.level}: ${n === 3 ? 'hat-trick' : `${n} goals`} for ${s.players[id].name}`, body: [`${s.players[id].name} scored ${n} as our ${r.level}s played ${opp}: ${ours ? r.hg : r.ag}-${ours ? r.ag : r.hg}.`] });
    }
  }
  const y = s.youthLeagues;
  for (const level of new Set(results.map((r) => r.level))) {
    const lg = y?.leagues[level];
    if (!y || !lg || lg.played !== lg.rounds.length) continue;
    const t = youthTable(y, level), pos = t.findIndex((r) => r.clubId === s.userClubId) + 1;
    out.push({ subject: pos === 1 ? `Our ${level}s are ${level} League champions!` : `${level} League: we finished ${ordinal(pos)}`,
      body: [`${name(t[0].clubId)} won the ${level} League with ${t[0].pts} points.${pos === 1 ? ' A great sign for the academy.' : ''}`] });
  }
  return out;
}

function ordinal(n: number) { const x = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (x[(v - 20) % 10] || x[v] || x[0]); }

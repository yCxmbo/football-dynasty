import { seasonProfile } from './season-profiles';
import { buildCalendarSlots } from './calendar-builder';
import { fixtureDate, sharedSeasonAnchor, planDomesticRounds } from './fixture-dates';
import { ADMINISTRATION_POINTS } from './distress';
/* Competitions, driven entirely by the world definition: leagues of any size with promotion and
   relegation, domestic cups (byes for any number of entrants), play-offs, super cups and continental
   competitions with group stages. The season calendar is built from all of them. */
import type { Rng } from './rng';
import type { CompId, CompInfo, CupState, Fixture, GameState, Slot } from './types';
import type { LeagueDef } from './worlddef';

/* ---------- lookups ---------- */
export const compInfo = (s: GameState, id: CompId): CompInfo => s.comps[id] ?? { id, name: id, short: id, kind: 'cup' };
export const compName = (s: GameState, id: CompId) => compInfo(s, id).name;
export const leagueDef = (s: GameState, id: string | undefined) => (id ? s.world.leagues.find((l) => l.id === id) : undefined);
export const countryName = (s: GameState, id: string) => s.world.countries.find((c) => c.id === id)?.name ?? id;
const leagueCache = new WeakMap<object, Map<string, string[]>>();
/** Club ids in a league (cached; call resetLeagueCache after clubs change league). */
export function clubsInLeague(s: GameState, leagueId: string) {
  let m = leagueCache.get(s.clubs);
  if (!m) {
    m = new Map();
    for (const c of Object.values(s.clubs)) if (c.league) { const l = m.get(c.league); if (l) l.push(c.id); else m.set(c.league, [c.id]); }
    leagueCache.set(s.clubs, m);
  }
  return [...(m.get(leagueId) ?? [])];
}
export const resetLeagueCache = (s: GameState) => { leagueCache.delete(s.clubs); };
export const leaguesOf = (s: GameState, country: string) => s.world.leagues.filter((l) => l.country === country).sort((a, b) => a.tier - b.tier);
export const topLeague = (s: GameState, country: string) => leaguesOf(s, country)[0];
export const isLeague = (s: GameState, id: CompId) => compInfo(s, id).kind === 'league';
export const userLeague = (s: GameState) => s.clubs[s.userClubId].league;
/** Rounds in one round robin (an odd number of clubs means a bye each round). */
const legRounds = (n: number) => (n % 2 ? n : n - 1);
export const leagueRounds = (n: number) => 2 * legRounds(n);
/** Rounds in a league this season: a double round robin, a single one (`single`, for very big leagues), or three
    rounds plus the split (12 clubs: 33 + 5). */
export function roundsOf(s: GameState, leagueId: string) {
  const n = clubsInLeague(s, leagueId).length;
  const def = leagueDef(s, leagueId);
  if (def?.zones) return 2 * (legRounds(Math.ceil(n / 2)) + 1);
  return def?.split ? 3 * (n - 1) + (n / 2 - 1) : def?.single ? legRounds(n) : leagueRounds(n);
}

/* ---------- zones (Argentina: Apertura and Clausura) ---------- */
export const APERTURA = 'Torneo Apertura', CLAUSURA = 'Torneo Clausura';
/** This season's two zones of a zones league: last season's, with the clubs that came up taking the places of those that went down. */
export function zonesOf(s: GameState, leagueId: string): [string[], string[]] {
  const clubs = clubsInLeague(s, leagueId);
  const def = leagueDef(s, leagueId);
  const prev = s.zones?.[leagueId] ?? (Array.isArray(def?.zones) ? def!.zones : undefined);
  const inL = new Set(clubs);
  let z: [string[], string[]];
  if (prev) z = [prev[0].filter((id) => inL.has(id)), prev[1].filter((id) => inL.has(id))];
  else z = [[], []];
  const placed = new Set([...z[0], ...z[1]]);
  // newcomers (or a first season without zones given): strongest first, into the smaller zone
  for (const id of clubs.filter((c) => !placed.has(c)).sort(byRep(s))) (z[0].length <= z[1].length ? z[0] : z[1]).push(id);
  while (z[0].length > z[1].length + 1) z[1].push(z[0].pop()!);
  while (z[1].length > z[0].length + 1) z[0].push(z[1].pop()!);
  (s.zones ??= {})[leagueId] = z;
  return z;
}
/** The rounds of one tournament: each zone's round robin, then the interzonal derby round (the clubs paired by zone order). */
function zoneRounds(z: [string[], string[]]): Array<Array<[string, string]>> {
  const a = roundRobin(z[0]), b = roundRobin(z[1]);
  const n = Math.max(a.length, b.length) / 2;
  const rounds: Array<Array<[string, string]>> = [];
  for (let i = 0; i < n; i++) rounds.push([...(a[i] ?? []), ...(b[i] ?? [])]);
  const derby: Array<[string, string]> = [];
  for (let i = 0; i < Math.min(z[0].length, z[1].length); i++) derby.push(i % 2 ? [z[1][i], z[0][i]] : [z[0][i], z[1][i]]);
  rounds.push(derby);
  return rounds;
}
/** A zone's table in one tournament (half 0 = Apertura, 1 = Clausura); interzonal games count for each side's zone. */
export function zoneTable(s: GameState, leagueId: string, half: 0 | 1, zone: 0 | 1): TableRow[] {
  const z = (s.zones?.[leagueId] ?? zonesOf(s, leagueId))[zone];
  const per = roundsOf(s, leagueId) / 2;
  const rows: Record<string, TableRow> = {};
  for (const id of z) rows[id] = { clubId: id, club: s.clubs[id].name, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, form: [], isUser: id === s.userClubId };
  for (const f of fixturesOf(s, leagueId)) {
    if (!f.result) continue;
    const md = Number(f.round.replace('Matchday ', '')); // the league round (f.matchday is the calendar slot)
    if (md <= half * per || md > (half + 1) * per) continue;
    const [h, a] = f.result.score;
    for (const [id, gf, ga] of [[f.homeId, h, a], [f.awayId, a, h]] as Array<[string, number, number]>) {
      const r = rows[id];
      if (!r) continue;
      r.p++; r.gf += gf; r.ga += ga;
      if (gf > ga) { r.w++; r.pts += 3; r.form.push('W'); } else if (gf < ga) { r.l++; r.form.push('L'); } else { r.d++; r.pts++; r.form.push('D'); }
    }
  }
  return Object.values(rows).map((r) => ({ ...r, form: r.form.slice(-5) }))
    .sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || x.club.localeCompare(y.club));
}
/** After a tournament's last round: its knockout, the top eight of each zone (first of one zone against eighth of the other). */
export function setupZoneKnockout(s: GameState, leagueId: string, half: 0 | 1) {
  const id = `${half ? 'tpc' : 'tpa'}-${leagueId}`;
  if (!s.comps[id] || s.cups[id]) return;
  const A = zoneTable(s, leagueId, half, 0).slice(0, 8).map((r) => r.clubId), B = zoneTable(s, leagueId, half, 1).slice(0, 8).map((r) => r.clubId);
  if (A.length < 8 || B.length < 8) return;
  // neighbouring ties meet in the next round; zone winners can only meet in the final
  const ties: Array<[string, string]> = [[A[0], B[7]], [B[3], A[4]], [B[2], A[5]], [A[1], B[6]], [B[0], A[7]], [A[3], B[4]], [A[2], B[5]], [B[1], A[6]]];
  const seeds = A.flatMap((x, i) => [x, B[i]]); // better placed first
  s.cups[id] = { round: 0, alive: [...A, ...B], exits: {}, seeds };
  for (const [h, a] of ties) add(s, id, 'Round of 16', h, a, { ko: true });
}

/** Knockout round names for a number of entrants; a first round thins the field to a power of two. */
/** "the Premier League" but "LaLiga", "Serie A", "Liga MX", "MLS": names used in English without an article. */
export const withThe = (name: string) => (/^(LaLiga|Serie |Ligue |Liga |Major League Soccer|MLS|2\. Bundesliga)/.test(name) ? name : `the ${name}`);

export function cupRoundNames(entrants: number): string[] {
  const p = 2 ** Math.floor(Math.log2(Math.max(2, entrants)));
  const out: string[] = [];
  if (entrants > p) out.push('First round');
  for (let k = p; k >= 2; k /= 2) out.push(k === 2 ? 'Final' : k === 4 ? 'Semi-final' : k === 8 ? 'Quarter-final' : `Round of ${k}`);
  return out;
}
const GROUP_ROUNDS = [1, 2, 3, 4, 5, 6].map((i) => `Group matchday ${i}`);
const LEAGUE_ROUNDS = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `League phase ${i}`);
export const continentalRounds = (size: number) => size === 36
  ? [...LEAGUE_ROUNDS, 'Knockout play-off', 'Round of 16', 'Quarter-final', 'Semi-final', 'Final']
  : [...GROUP_ROUNDS, ...(size === 32 ? ['Round of 16'] : []), 'Quarter-final', 'Semi-final', 'Final'];

/** Size this season from the clubs available: the 36-club league phase when the format asks for it and enough clubs take part, else groups of four. */
const continentalSize = (n: number, def: { size: number; format?: string }) =>
  def.format === 'league' && n >= 36 ? 36 : n >= 32 && def.size >= 32 ? 32 : n >= 16 ? 16 : 0;

function cupEntrants(s: GameState, cupId: string) {
  const def = s.world.cups.find((c) => c.id === cupId)!;
  return Object.values(s.clubs).filter((c) => c.country === def.country && c.league && def.tiers.includes(leagueDef(s, c.league)!.tier))
    .sort((a, b) => a.division - b.division || b.reputation - a.reputation).map((c) => c.id);
}

/** This season's competitions from the world definition. */
export function buildComps(s: GameState) {
  const comps: Record<string, CompInfo> = {};
  for (const l of s.world.leagues) {
    comps[l.id] = { id: l.id, name: l.name, short: l.short ?? l.name, kind: 'league', country: l.country, tier: l.tier, size: clubsInLeague(s, l.id).length };
    if (l.zones) for (const [k, name] of [['tpa', APERTURA], ['tpc', CLAUSURA]] as const) comps[`${k}-${l.id}`] = { id: `${k}-${l.id}`, name, short: name, kind: 'title', country: l.country, tier: l.tier, leagueId: l.id, rounds: ['Round of 16', 'Quarter-final', 'Semi-final', 'Final'] };
    if (l.titlePlayoff && clubsInLeague(s, l.id).length >= 8) comps[`tp-${l.id}`] = { id: `tp-${l.id}`, name: l.titlePlayoff.name, short: l.titlePlayoff.name, kind: 'title', country: l.country, tier: l.tier, leagueId: l.id, rounds: ['Quarter-final', 'Semi-final', 'Final'] };
    if (l.playoff) comps[`po-${l.id}`] = { id: `po-${l.id}`, name: `${l.name} play-offs`, short: 'Play-offs', kind: 'playoff', country: l.country, tier: l.tier, leagueId: l.id, rounds: ['Semi-final', 'Final'] };
  }
  for (const c of s.world.cups) comps[c.id] = { id: c.id, name: c.name, short: c.name, kind: 'cup', country: c.country, rounds: cupRoundNames(cupEntrants(s, c.id).length), main: c.main };
  for (const country of s.world.countries) {
    // a named super cup always runs; an unnamed one needs a main cup; false means none
    if (country.superCup === false || !topLeague(s, country.id)) continue;
    if (!country.superCup && !s.world.cups.some((c) => c.country === country.id && c.main)) continue;
    comps[`sc-${country.id}`] = { id: `sc-${country.id}`, name: country.superCup || `${country.name} Super Cup`, short: country.superCup || 'Super Cup', kind: 'super', country: country.id, rounds: ['Final'] };
  }
  const usedFillers = new Set(Object.values(s.qualified).flat());
  for (const k of s.world.continental) {
    // the field is the qualified clubs plus fillers not already playing elsewhere (same order as setupContinental)
    let n = new Set(s.qualified[k.id] ?? []).size;
    for (const f of k.fillers ?? []) if (n < k.size && s.clubs[f] && !usedFillers.has(f)) { usedFillers.add(f); n++; }
    const size = continentalSize(n, k) || 16;
    comps[k.id] = { id: k.id, name: k.name, short: k.short ?? k.name, kind: 'continental', rank: k.rank, size, rounds: continentalRounds(size) };
  }
  comps.friendly = { id: 'friendly', name: 'Friendly', short: 'Friendly', kind: 'friendly', rounds: ['Friendly'] };
  s.comps = comps;
}

/* ---------- calendar ---------- */
interface Entry { week: number; day: Slot['day']; comp: CompId; round: string }
const OFFSET: Record<Slot['day'], number> = { Sat: 0, Sun: 1, Tue: 3, Wed: 4, Thu: 5 };

export function makeCalendar(s: GameState, year: number, options: { experimentalDomestic?: boolean } = {}): Slot[] {
  const leagues = s.world.leagues.map((l) => ({ l, r: roundsOf(s, l.id) }));
  const W = Math.max(...leagues.map((x) => x.r));
  s.leagueWeeks = W;
  const entries: Entry[] = [];
  // leagues: shorter leagues spread their rounds over the same season
  for (const { l, r } of leagues) for (let i = 1; i <= r; i++) entries.push({ week: Math.round((i * W) / r), day: 'Sat', comp: l.id, round: `Matchday ${i}` });
  // super cups open the season
  for (const c of Object.values(s.comps)) if (c.kind === 'super') entries.push({ week: 0, day: 'Sat', comp: c.id, round: 'Final' });
  // continental: groups and knockouts on fixed fractions of the season; rank 1 Wednesdays, rank 2+ Thursdays
  const frac = (f: number) => Math.max(1, Math.round(f * W));
  const contWeeks = new Set<number>();
  for (const c of Object.values(s.comps).filter((x) => x.kind === 'continental')) {
    const day: Slot['day'] = c.rank === 1 ? 'Wed' : 'Thu';
    const plan: Array<[string, number]> = c.size === 36
      ? [...[0.05, 0.1, 0.15, 0.2, 0.26, 0.32, 0.38, 0.44].map((f, i) => [LEAGUE_ROUNDS[i], frac(f)] as [string, number]),
        ['Knockout play-off', frac(0.52)], ['Round of 16', frac(0.6)], ['Quarter-final', frac(0.7)], ['Semi-final', frac(0.82)]]
      : [...[0.06, 0.14, 0.22, 0.3, 0.38, 0.46].map((f, i) => [GROUP_ROUNDS[i], frac(f)] as [string, number]),
        ...(c.size === 32 ? [['Round of 16', frac(0.6)] as [string, number]] : []), ['Quarter-final', frac(0.7)], ['Semi-final', frac(0.82)]];
    for (const [round, week] of plan) { entries.push({ week, day, comp: c.id, round }); contWeeks.add(week); }
    entries.push({ week: W + 3, day: c.rank === 1 ? 'Sat' : 'Wed', comp: c.id, round: 'Final' });
  }
  // domestic cups: midweeks without continental football; the main cup ends after the league, the second in spring
  const free = Array.from({ length: W - 3 }, (_, i) => i + 2).filter((w) => !contWeeks.has(w));
  for (const country of s.world.countries) {
    const cups = Object.values(s.comps).filter((c) => c.kind === 'cup' && c.country === country.id).sort((a, b) => Number(!!b.main) - Number(!!a.main));
    cups.forEach((c, ci) => {
      const rounds = c.rounds!;
      const pool = free.filter((_, i) => i % Math.max(1, cups.length) === ci % Math.max(1, cups.length));
      const before = rounds.slice(0, -1);
      const span = ci === 0 ? pool : pool.filter((w) => w < W * 0.6);
      // spread the rounds over the span, each in a later week than the one before (a round needs the last one's winners)
      let last = 1;
      before.forEach((round, i) => {
        const want = span[Math.min(span.length - 1, Math.round(((i + 0.5) * span.length) / Math.max(1, before.length)))] ?? 2 + i;
        const week = want > last ? want : (pool.find((w) => w > last) ?? free.find((w) => w > last) ?? last + 1);
        last = week;
        entries.push({ week, day: ci === 0 ? 'Wed' : 'Tue', comp: c.id, round });
      });
      entries.push(ci === 0 ? { week: Math.max(W + 1, last + 1), day: 'Sat', comp: c.id, round: 'Final' } : { week: Math.max(frac(0.62), last + 1), day: 'Sun', comp: c.id, round: 'Final' });
    });
  }
  // Anchor each knockout phase to the actual scheduled league round.
  const roundWeek = (leagueId: string, round: number) => entries.find(e => e.comp === leagueId && e.round === `Matchday ${round}`)?.week ?? W;
  // play-offs straight after the league
  for (const c of Object.values(s.comps).filter((x) => x.kind === 'playoff')) {
    const end = roundWeek(c.leagueId!, roundsOf(s, c.leagueId!));
    entries.push({ week: end, day: 'Wed', comp: c.id, round: 'Semi-final' }, { week: end + 1, day: 'Sun', comp: c.id, round: 'Final' });
  }
  // title play-offs after the regular season, at the higher seed's ground
  for (const c of Object.values(s.comps).filter((x) => x.kind === 'title')) {
    if (c.id.startsWith('tpa-')) {
      // the Apertura's knockout, midweek after its last round
      const r = roundsOf(s, c.leagueId!), w = roundWeek(c.leagueId!, r / 2);
      ['Round of 16', 'Quarter-final', 'Semi-final', 'Final'].forEach((round, i) => entries.push({ week: w + 1 + i, day: 'Wed', comp: c.id, round }));
    } else {
      const end = roundWeek(c.leagueId!, roundsOf(s, c.leagueId!));
      if (c.id.startsWith('tpc-')) entries.push({ week: end + 1, day: 'Tue', comp: c.id, round: 'Round of 16' }, { week: end + 2, day: 'Sun', comp: c.id, round: 'Quarter-final' }, { week: end + 2, day: 'Wed', comp: c.id, round: 'Semi-final' }, { week: end + 3, day: 'Sun', comp: c.id, round: 'Final' });
      else entries.push({ week: end + 1, day: 'Tue', comp: c.id, round: 'Quarter-final' }, { week: end + 2, day: 'Sun', comp: c.id, round: 'Semi-final' }, { week: end + 3, day: 'Sun', comp: c.id, round: 'Final' });
    }
  }
  const start = sharedSeasonAnchor(year);
  const dateOf = (e: Entry) => fixtureDate(start, e.week, OFFSET[e.day]);
  const dated = entries.map(e => ({ comp: e.comp, round: e.round, date: dateOf(e) }));
  // Experimental construction only: callers must not install this calendar in
  // a career until independent season lifecycle and cup scheduling are ready.
  if (options.experimentalDomestic) {
    for (const { l, r } of leagues) {
      const planned = planDomesticRounds(l.country, year, r);
      const dates = new Map(planned.map(p => [`Matchday ${p.round}`, p.date]));
      for (const entry of dated) if (entry.comp === l.id) entry.date = dates.get(entry.round) ?? entry.date;
    }
    // Preserve the existing knockout intervals relative to each qualifying round.
    for (const comp of Object.values(s.comps)) {
      if ((comp.kind !== 'title' && comp.kind !== 'playoff') || !comp.leagueId) continue;
      const round = `Matchday ${roundsOf(s, comp.leagueId) / (comp.id.startsWith('tpa-') ? 2 : 1)}`;
      const original = entries.find(e => e.comp === comp.leagueId && e.round === round);
      const revised = dated.find(e => e.comp === comp.leagueId && e.round === round);
      if (!original || !revised) continue;
      const shiftWeeks = Math.ceil((Date.parse(revised.date) - Date.parse(dateOf(original))) / (7 * 86400000));
      for (const entry of dated) if (entry.comp === comp.id) {
        entry.date = new Date(Date.parse(entry.date) + shiftWeeks * 7 * 86400000).toISOString().slice(0, 10);
      }
    }
    // Domestic cups follow the top division's opening date. Retain the
    // original weekday and knockout spacing by shifting in whole weeks.
    for (const comp of Object.values(s.comps)) {
      if ((comp.kind !== 'cup' && comp.kind !== 'super') || !comp.country) continue;
      const league = topLeague(s, comp.country);
      if (!league) continue;
      const original = entries.find(e => e.comp === league.id && e.round === 'Matchday 1');
      const revised = dated.find(e => e.comp === league.id && e.round === 'Matchday 1');
      if (!original || !revised) continue;
      const shiftWeeks = Math.floor((Date.parse(revised.date) - Date.parse(dateOf(original))) / (7 * 86400000));
      for (const entry of dated) if (entry.comp === comp.id) {
        entry.date = new Date(Date.parse(entry.date) + shiftWeeks * 7 * 86400000).toISOString().slice(0, 10);
      }
    }
    // Continental competitions with exclusively calendar-year qualification
    // countries follow those countries' opening season. Mixed or unspecified
    // qualification regions retain the shared dates rather than guessing.
    for (const def of s.world.continental) {
      const countries = Object.entries(def.places).filter(([, places]) => places > 0).map(([country]) => country);
      if (!countries.length || !countries.every(country => seasonProfile(country).format === 'calendar-year')) continue;
      const shifts: number[] = [];
      for (const country of countries) {
        const league = topLeague(s, country);
        if (!league) continue;
        const original = entries.find(e => e.comp === league.id && e.round === 'Matchday 1');
        const revised = dated.find(e => e.comp === league.id && e.round === 'Matchday 1');
        if (original && revised) shifts.push(Math.floor((Date.parse(revised.date) - Date.parse(dateOf(original))) / (7 * 86400000)));
      }
      if (shifts.length !== countries.length) continue;
      // Use the latest opening among the qualifying countries, retaining
      // the existing group/knockout intervals and weekdays.
      const shiftWeeks = Math.max(...shifts);
      for (const entry of dated) if (entry.comp === def.id) {
        entry.date = new Date(Date.parse(entry.date) + shiftWeeks * 7 * 86400000).toISOString().slice(0, 10);
      }
    }
    const earliest = dated.reduce((min, e) => e.date < min ? e.date : min, start.toISOString().slice(0, 10));
    const anchor = new Date(earliest);
    anchor.setUTCDate(anchor.getUTCDate() - (anchor.getUTCDay() + 1) % 7);
    return buildCalendarSlots(dated, anchor.toISOString().slice(0, 10));
  }
  return buildCalendarSlots(dated, start.toISOString().slice(0, 10));
}

export const slotFor = (s: GameState, comp: CompId, round: string) => s.calendar.find((x) => x.entries.some((e) => e.comp === comp && e.round === round));
export const currentSlot = (s: GameState) => s.calendar[Math.min(s.matchday, s.calendar.length) - 1];
/** League week of the current slot (0 = pre-season, 99 = season over). */
export const currentWeek = (s: GameState) => (s.matchday > s.calendar.length ? 99 : currentSlot(s).week);

/* ---------- fixtures ---------- */
function roundRobin(ids: string[]): Array<Array<[string, string]>> {
  const list = [...ids];
  if (list.length % 2) list.push('BYE');
  const n = list.length, half = n / 2, rounds: Array<Array<[string, string]>> = [];
  const rot = [...list];
  for (let r = 0; r < n - 1; r++) {
    const pairs: Array<[string, string]> = [];
    for (let i = 0; i < half; i++) {
      const a = rot[i], b = rot[n - 1 - i];
      if (a !== 'BYE' && b !== 'BYE') pairs.push(r % 2 === 0 ? [a, b] : [b, a]);
    }
    rounds.push(pairs);
    rot.splice(1, 0, rot.pop() as string);
  }
  return [...rounds, ...rounds.map((ps) => ps.map(([h, a]) => [a, h] as [string, string]))];
}

function add(s: GameState, comp: CompId, round: string, home: string, away: string, extra: Partial<Fixture> = {}) {
  const slot = slotFor(s, comp, round);
  if (!slot) return;
  s.fixtures.push({ id: `${s.year}-${comp}-${s.nextId++}`, matchday: slot.index, date: slot.date, homeId: home, awayId: away, comp, round, ...extra });
}

export interface TableRow { clubId: string; club: string; p: number; w: number; d: number; l: number; gf: number; ga: number; pts: number; form: ('W' | 'D' | 'L')[]; isUser: boolean }

/** Each competition's fixtures in matchday order (rebuilt when the fixture list changes size or is replaced). */
const byComp = new WeakMap<Fixture[], { n: number; last?: string; map: Map<CompId, Fixture[]> }>();
export function fixturesOf(s: GameState, comp: CompId): Fixture[] {
  const list = s.fixtures;
  let c = byComp.get(list);
  if (!c || c.n !== list.length || c.last !== list[list.length - 1]?.id) {
    const map = new Map<CompId, Fixture[]>();
    for (const f of list) { const l = map.get(f.comp); if (l) l.push(f); else map.set(f.comp, [f]); }
    for (const l of map.values()) l.sort((a, b) => a.matchday - b.matchday);
    c = { n: list.length, last: list[list.length - 1]?.id, map };
    byComp.set(list, c);
  }
  return c.map.get(comp) ?? [];
}

/** Tables, remembered until a result in the competition changes (copies are handed out). */
const tables = new WeakMap<Fixture[], Map<string, { stamp: string; rows: TableRow[] }>>();
export function tableOf(s: GameState, comp: CompId, ids: string[], group?: number): TableRow[] {
  let played = 0;
  for (const f of fixturesOf(s, comp)) if (f.result) played++;
  const adminStamp = ids.filter(id => s.clubs[id]?.financialDistress?.sanctionedYear === s.year).join(',');
  const stamp = `${s.year}|${adminStamp}|${played}|${ids.length}|${ids[0] ?? ''}|${s.userClubId}|${s.deductions ? JSON.stringify(s.deductions) : ''}`;
  let m = tables.get(s.fixtures);
  if (!m) { m = new Map(); tables.set(s.fixtures, m); }
  const key = `${comp}|${group ?? ''}`;
  const hit = m.get(key);
  if (hit && hit.stamp === stamp) return hit.rows.map((r) => ({ ...r, form: [...r.form] }));
  const rows = computeTable(s, comp, ids, group);
  m.set(key, { stamp, rows });
  return rows.map((r) => ({ ...r, form: [...r.form] }));
}
function computeTable(s: GameState, comp: CompId, ids: string[], group?: number): TableRow[] {
  const rows: Record<string, TableRow> = {};
  for (const id of ids) rows[id] = { clubId: id, club: s.clubs[id].name, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, form: [], isUser: id === s.userClubId };
  for (const f of fixturesOf(s, comp)) {
    if (!f.result || (group !== undefined && f.group !== group)) continue;
    const H = rows[f.homeId], A = rows[f.awayId];
    if (!H || !A) continue;
    const [h, a] = f.result!.score;
    H.p++; A.p++; H.gf += h; H.ga += a; A.gf += a; A.ga += h;
    if (h > a) { H.w++; A.l++; H.pts += 3; H.form.push('W'); A.form.push('L'); }
    else if (h < a) { A.w++; H.l++; A.pts += 3; A.form.push('W'); H.form.push('L'); }
    else { H.d++; A.d++; H.pts++; A.pts++; H.form.push('D'); A.form.push('D'); }
  }
  if (group === undefined && s.world.leagues.some(l => l.id === comp)) for (const id of ids) if (rows[id] && s.clubs[id]?.financialDistress?.sanctionedYear === s.year) rows[id].pts -= ADMINISTRATION_POINTS;
  // points deductions (a scenario's), in league tables only
  if (s.deductions && group === undefined) for (const [id, n] of Object.entries(s.deductions)) if (rows[id] && s.world.leagues.some((l) => l.id === comp)) rows[id].pts -= n;
  return Object.values(rows).map((r) => ({ ...r, form: r.form.slice(-5) }))
    .sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || a.club.localeCompare(b.club));
}
export function leagueTableOf(s: GameState, leagueId: string) {
  const t = tableOf(s, leagueId, clubsInLeague(s, leagueId));
  const halves = s.groups[`split-${leagueId}`];
  if (!halves) return t;
  // after the split, a club stays in its half whatever the points
  const top = new Set(halves[0]);
  return [...t.filter((r) => top.has(r.clubId)), ...t.filter((r) => !top.has(r.clubId))];
}

/** After the third round robin of a split league: the halves, and their last five rounds. */
export function setupSplit(s: GameState, leagueId: string, leagueRound: number) {
  { const l = leagueDef(s, leagueId); if (l?.zones && leagueRound === roundsOf(s, leagueId) / 2) setupZoneKnockout(s, leagueId, 0); }
  for (const l of s.world.leagues.filter((x) => x.id === leagueId)) {
    if (!l.split || s.groups[`split-${l.id}`]) continue;
    const n = clubsInLeague(s, l.id).length;
    if (leagueRound !== 3 * (n - 1)) continue;
    const t = leagueTableOf(s, l.id).map((r) => r.clubId);
    const halves = [t.slice(0, n / 2), t.slice(n / 2)];
    s.groups[`split-${l.id}`] = halves;
    for (const half of halves) {
      const single = roundRobin(half).slice(0, half.length - 1);
      single.forEach((pairs, i) => pairs.forEach(([h, a]) => add(s, l.id, `Matchday ${3 * (n - 1) + i + 1}`, h, a)));
    }
  }
}
export const leagueDone = (s: GameState) => s.fixtures.filter((f) => isLeague(s, f.comp)).every((f) => f.result);

const byRep = (s: GameState) => (a: string, b: string) => s.clubs[b].reputation - s.clubs[a].reputation;

function shuffle<T>(rng: Rng, list: T[]) {
  const pool = [...list];
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool;
}
function drawPairs(rng: Rng, ids: string[]): Array<[string, string]> {
  const pool = shuffle(rng, ids);
  const out: Array<[string, string]> = [];
  for (let i = 0; i + 1 < pool.length; i += 2) out.push([pool[i], pool[i + 1]]);
  return out;
}

/** Everything drawn at the start of a season: league fixtures, super cups, first cup rounds, continental groups. */
/** Append initial regular-season fixtures only for the selected leagues.
 * Caller supplies an empty fixture scope and the new calendar slots. */
export function setupDomesticLeagueFixtures(s: GameState, leagueIds: ReadonlySet<string>) {
  if (s.fixtures.some(f => leagueIds.has(f.comp))) throw new RangeError('Domestic fixtures already exist');
  for (const l of s.world.leagues) {
    if (!leagueIds.has(l.id)) continue;
    if (l.zones) {
      // Apertura (rounds 1..n), then the Clausura: the same games, home and away swapped
      const ap = zoneRounds(zonesOf(s, l.id));
      [...ap, ...ap.map((ps) => ps.map(([h, a]) => [a, h] as [string, string]))].forEach((pairs, i) => pairs.forEach(([h, a]) => add(s, l.id, `Matchday ${i + 1}`, h, a)));
      continue;
    }
    const rr = roundRobin(clubsInLeague(s, l.id));
    // split leagues play a third round (first half again, home and away swapped from the season's start)
    const rounds = l.split ? [...rr, ...rr.slice(0, rr.length / 2).map((ps) => ps.map(([h, a]) => [a, h] as [string, string]))] : l.single ? rr.slice(0, rr.length / 2) : rr;
    rounds.forEach((pairs, i) => pairs.forEach(([h, a]) => add(s, l.id, `Matchday ${i + 1}`, h, a)));
  }
}

/** Initialize only selected domestic cups and super cups on an existing calendar.
 * Callers must archive and remove old fixtures and cup state first. */
export function setupDomesticCupFixtures(s: GameState, rng: Rng, scope: ReadonlySet<string>) {
  for (const id of scope) {
    const c = s.comps[id];
    if (!c || (c.kind !== 'cup' && c.kind !== 'super')) throw new RangeError('Unknown domestic cup');
    if (s.fixtures.some(f => f.comp === id) || s.cups[id]) throw new RangeError('Domestic cup already initialized');
    if (c.kind === 'cup' && !slotFor(s, id, c.rounds![0])) throw new RangeError('Missing domestic cup opening round');
    if (c.kind === 'super' && (s.qualified[id]?.length ?? 0) >= 2 && !slotFor(s, id, 'Final')) throw new RangeError('Missing super cup final');
  }
  for (const c of Object.values(s.comps)) {
    if (!scope.has(c.id)) continue;
    if (c.kind === 'super') {
      const [a, b] = s.qualified[c.id] ?? [];
      if (a && b) { add(s, c.id, 'Final', a, b, { ko: true, neutral: true }); s.cups[c.id] = { round: 0, alive: [a, b], exits: {} }; }
    } else if (c.kind === 'cup') {
      const entrants = cupEntrants(s, c.id);
      const p = 2 ** Math.floor(Math.log2(entrants.length));
      const first = entrants.length > p ? entrants.slice(entrants.length - 2 * (entrants.length - p)) : entrants;
      const waiting = entrants.length > p ? entrants.slice(0, entrants.length - 2 * (entrants.length - p)) : [];
      s.cups[c.id] = { round: 0, alive: waiting, exits: {} };
      for (const [h, a] of drawPairs(rng, first)) add(s, c.id, c.rounds![0], h, a, { ko: true, neutral: c.rounds![0] === 'Final' });
    }
  }
}

export function setupSeason(s: GameState, rng: Rng) {
  s.fixtures = [];
  s.cups = {};
  s.groups = {};
  setupDomesticLeagueFixtures(s, new Set(s.world.leagues.map(l => l.id)));
  // Preserve competition iteration order, including random draws.
  for (const c of Object.values(s.comps)) {
    if (c.kind === 'cup' || c.kind === 'super') setupDomesticCupFixtures(s, rng, new Set([c.id]));
    else if (c.kind === 'continental') setupContinental(s, rng, c);
  }
}

/** Prepare the selected continental field using the existing filler policy.
 * Strict scoped initialization requires a compatible complete calendar. */
export function setupScopedContinental(s: GameState, rng: Rng, id: string): boolean {
  const c = s.comps[id], def = s.world.continental.find(k => k.id === id);
  if (!c || c.kind !== 'continental' || !def || s.cups[id] || s.groups[id] || s.fixtures.some(f => f.comp === id)) return false;
  const qualified = s.qualified[id] ?? [];
  if (new Set(qualified).size !== qualified.length || qualified.some(club => !s.clubs[club])) return false;
  if (qualified.some(club => Object.entries(s.qualified).some(([other, field]) => other !== id && s.comps[other]?.kind === 'continental' && field.includes(club)))) return false;
  const field = [...qualified];
  for (const filler of def.fillers ?? []) {
    if (field.length >= (c.size ?? 16)) break;
    if (s.clubs[filler] && !field.includes(filler) && !Object.values(s.qualified).some(q => q.includes(filler))) field.push(filler);
  }
  const size = continentalSize(field.length, def);
  if (!size || size < qualified.length || continentalRounds(size).some(round => !slotFor(s, id, round))) return false;
  setupContinental(s, rng, c);
  return true;
}

function setupContinental(s: GameState, rng: Rng, c: CompInfo) {
  const def = s.world.continental.find((k) => k.id === c.id)!;
  const field = [...new Set(s.qualified[c.id] ?? [])].filter((id) => s.clubs[id]);
  for (const f of def.fillers ?? []) if (field.length < (c.size ?? 16) && s.clubs[f] && !field.includes(f) && !Object.values(s.qualified).some((q) => q.includes(f))) field.push(f);
  const size = continentalSize(field.length, def);
  if (!size) return; // not enough clubs this season
  c.size = size; c.rounds = continentalRounds(size);
  const entrants = field.sort(byRep(s)).slice(0, size);
  s.qualified[c.id] = entrants; // fillers used here can't fill a later competition
  if (size === 36) { setupLeaguePhase(s, rng, c, entrants); return; }
  const G = size / 4;
  const groups: string[][] = Array.from({ length: G }, () => []);
  for (let pot = 0; pot < 4; pot++) {
    const potClubs = shuffle(rng, entrants.slice(pot * G, pot * G + G));
    // keep clubs from the same country apart where the pot allows it
    for (let g = 0; g < G; g++) {
      const clash = (id: string) => groups[g].some((x) => s.clubs[x].country === s.clubs[id].country);
      let k = potClubs.findIndex((id) => !clash(id));
      if (k < 0) k = 0;
      groups[g].push(potClubs.splice(k, 1)[0]);
    }
  }
  s.groups[c.id] = groups;
  groups.forEach((g, gi) => roundRobin(g).forEach((pairs, r) => pairs.forEach(([h, a]) => add(s, c.id, GROUP_ROUNDS[r], h, a, { group: gi }))));
  s.cups[c.id] = { round: 0, alive: [...entrants], exits: {} };
}

/** The 36-club league phase: eight matches each against eight different opponents, in one table.
    Pairings come from rounds of a round robin, so nobody plays twice on a matchday; the eight rounds are
    picked to keep clubs from the same country apart and to mix strong and weaker opponents. */
function setupLeaguePhase(s: GameState, rng: Rng, c: CompInfo, entrants: string[]) {
  // interleave the four pots of nine around the circle so every round mixes pots
  const pots = [0, 1, 2, 3].map((p) => shuffle(rng, entrants.slice(p * 9, p * 9 + 9)));
  const circle = Array.from({ length: 36 }, (_, i) => pots[i % 4][Math.floor(i / 4)]);
  const all = roundRobin(circle).slice(0, 35); // the first half: 35 rounds of 18 pairs, every pair once
  const potOf = new Map(entrants.map((id, i) => [id, Math.floor(i / 9)]));
  const score = (pairs: Array<[string, string]>) => pairs.reduce((a, [h, aw]) => a + (s.clubs[h].country === s.clubs[aw].country ? 10 : 0) + (potOf.get(h) === potOf.get(aw) ? 1 : 0), 0);
  const ranked = shuffle(rng, all.map((pairs, i) => ({ pairs, i }))).sort((x, y) => score(x.pairs) - score(y.pairs));
  const chosen = ranked.slice(0, 8);
  // home and away: four of each where possible
  const home = new Map<string, number>(entrants.map((id) => [id, 0]));
  s.groups[c.id] = [entrants];
  chosen.forEach(({ pairs }, r) => pairs.forEach(([x, y]) => {
    const [h, a] = (home.get(x)! < home.get(y)! || (home.get(x) === home.get(y) && rng.chance(0.5))) ? [x, y] : [y, x];
    home.set(h, home.get(h)! + 1);
    add(s, c.id, LEAGUE_ROUNDS[r], h, a, { group: 0 });
  }));
  s.cups[c.id] = { round: 0, alive: [...entrants], exits: {} };
}

export function winnerOf(f: Fixture) {
  const r = f.result!;
  if (r.winnerId) return r.winnerId;
  if (r.score[0] !== r.score[1]) return r.score[0] > r.score[1] ? f.homeId : f.awayId;
  return r.pens && r.pens[1] > r.pens[0] ? f.awayId : f.homeId;
}
export const loserOf = (f: Fixture) => (winnerOf(f) === f.homeId ? f.awayId : f.homeId);

/** After a slot: records exits and draws the next round of any finished knockout round. Returns news lines. */
export function advanceCups(s: GameState, rng: Rng, slot: Slot): string[] {
  const news: string[] = [];
  for (const e of slot.entries) {
    const c = compInfo(s, e.comp);
    if (c.kind === 'league' || c.kind === 'friendly') continue;
    const cup = (s.cups[c.id] ??= { round: 0, alive: [], exits: {} } as CupState);
    const played = s.fixtures.filter((f) => f.comp === c.id && f.round === e.round && f.result);
    if (!played.length) continue;
    if (e.round.startsWith('League phase')) {
      if (e.round !== LEAGUE_ROUNDS[7]) continue;
      // top eight straight to the round of 16; 9th–24th play off (9 v 24, 10 v 23 …); the rest are out
      const t = tableOf(s, c.id, (s.groups[c.id] ?? [[]])[0], 0).map((r) => r.clubId);
      for (const id of t.slice(24)) cup.exits[id] = 'League phase';
      cup.seeds = t.slice(0, 8);
      for (let i = 0; i < 8; i++) add(s, c.id, 'Knockout play-off', t[8 + i], t[23 - i], { ko: true });
      cup.alive = t.slice(0, 24);
      cup.round = 8;
      continue;
    }
    if (e.round === 'Knockout play-off' && cup.seeds) {
      for (const f of played) cup.exits[loserOf(f)] = e.round;
      // seed k meets the winner of the tie between 17-k and 16+k (1st v winner of 16th/17th …)
      const ties = s.fixtures.filter((f) => f.comp === c.id && f.round === e.round);
      cup.seeds.forEach((seed, k) => {
        const tie = ties[7 - k];
        add(s, c.id, 'Round of 16', seed, winnerOf(tie), { ko: true });
      });
      cup.alive = [...cup.seeds, ...ties.map(winnerOf)];
      cup.round = c.rounds!.indexOf('Round of 16');
      continue;
    }
    if (c.kind === 'title' && e.round !== 'Final' && cup.seeds) {
      // the bracket is fixed: winners of neighbouring ties meet, the better seed at home
      for (const f of played) cup.exits[loserOf(f)] = e.round;
      const ties = s.fixtures.filter((f) => f.comp === c.id && f.round === e.round);
      const winners = ties.map(winnerOf);
      const seed = (id: string) => cup.seeds!.indexOf(id);
      const next = c.rounds![c.rounds!.indexOf(e.round) + 1];
      for (let i = 0; i < winners.length; i += 2) {
        const [x, y] = [winners[i], winners[i + 1]];
        const [h, a] = seed(x) <= seed(y) ? [x, y] : [y, x];
        add(s, c.id, next, h, a, { ko: true });
      }
      cup.alive = winners;
      cup.round = c.rounds!.indexOf(next);
      continue;
    }
    if (e.round.startsWith('Group')) {
      if (e.round !== GROUP_ROUNDS[5]) continue;
      const groups = s.groups[c.id] ?? [];
      const winners: string[] = [], runners: string[] = [];
      groups.forEach((g, gi) => {
        const t = tableOf(s, c.id, g, gi);
        winners.push(t[0].clubId); runners.push(t[1].clubId);
        for (const r of t.slice(2)) cup.exits[r.clubId] = 'Group stage';
      });
      const next = c.rounds![6];
      winners.forEach((w, i) => add(s, c.id, next, w, runners[(i + 1) % runners.length], { ko: true }));
      cup.alive = [...winners, ...runners];
      cup.round = 6;
      continue;
    }
    const winners = played.map(winnerOf);
    for (const f of played) cup.exits[loserOf(f)] = e.round;
    if (e.round === 'Final') {
      const f = played[0];
      cup.winner = winnerOf(f); cup.runnerUp = loserOf(f);
      cup.exits[cup.winner] = 'Winners'; cup.exits[cup.runnerUp] = 'Final';
      cup.alive = [cup.winner];
      news.push(`${s.clubs[cup.winner].name} win ${withThe(c.name)}!`);
      continue;
    }
    const rounds = c.rounds!;
    const idx = rounds.indexOf(e.round);
    const entrants = c.kind === 'cup' && idx === 0 && cup.alive.length ? [...cup.alive, ...winners] : winners;
    cup.alive = entrants;
    cup.round = idx + 1;
    const next = rounds[idx + 1];
    const neutral = next === 'Final' || (c.kind === 'cup' && c.main && next === 'Semi-final');
    for (const [h, a] of drawPairs(rng, entrants)) add(s, c.id, next, h, a, { ko: true, neutral });
  }
  return news;
}

/** After the last league round: promotion play-off semi-finals, and title play-off quarter-finals (1 v 8, 4 v 5, 2 v 7, 3 v 6). */
export function setupPlayoffs(s: GameState, leagueId?: string) {
  for (const l of s.world.leagues) if (l.zones && (!leagueId || l.id === leagueId)) setupZoneKnockout(s, l.id, 1);
  for (const c of Object.values(s.comps).filter((x) => x.kind === 'title' && x.id.startsWith('tp-') && (!leagueId || x.leagueId === leagueId) && !s.cups[x.id])) {
    const top = leagueTableOf(s, c.leagueId!).slice(0, 8).map((r) => r.clubId);
    s.cups[c.id] = { round: 0, alive: top, exits: {}, seeds: top };
    for (const [a, b] of [[0, 7], [3, 4], [1, 6], [2, 5]]) add(s, c.id, 'Quarter-final', top[a], top[b], { ko: true });
  }
  for (const c of Object.values(s.comps).filter((x) => x.kind === 'playoff' && (!leagueId || x.leagueId === leagueId) && !s.cups[x.id])) {
    const l = leagueDef(s, c.leagueId)!;
    const t = leagueTableOf(s, l.id);
    const [a] = l.playoff!;
    // reserve sides can't go up, so the places pass to the next clubs
    const four = t.filter((r) => !s.clubs[r.clubId].reserve).slice(a - 1, a + 3).map((r) => r.clubId);
    s.cups[c.id] = { round: 0, alive: four, exits: {} };
    add(s, c.id, 'Semi-final', four[0], four[3], { ko: true });
    add(s, c.id, 'Semi-final', four[1], four[2], { ko: true });
  }
}

/** Furthest stage reached in a knockout or continental competition this season. */
export function cupResult(s: GameState, comp: CompId, clubId: string): string | undefined {
  const cup = s.cups[comp];
  if (!cup) return undefined;
  if (cup.winner === clubId) return 'Winners';
  if (cup.exits[clubId]) return cup.exits[clubId];
  const entered = s.fixtures.some((f) => f.comp === comp && (f.homeId === clubId || f.awayId === clubId));
  return entered ? compInfo(s, comp).rounds?.[cup.round] : undefined;
}

/** Season end: promotion (automatic + play-off winner) and relegation along each country's pyramid. */
export function promotionsAndRelegations(s: GameState, countryId?: string) {
  const moves: Record<string, { to: string; dir: 'promoted' | 'relegated' }> = {};
  const champions: Record<string, string> = {};
  for (const country of s.world.countries) {
    if (countryId !== undefined && country.id !== countryId) continue;
    const ls = leaguesOf(s, country.id);
    ls.forEach((l, i) => {
      const t = leagueTableOf(s, l.id);
      if (!t.length) return;
      champions[l.id] = s.cups[`${l.zones ? 'tpc' : 'tp'}-${l.id}`]?.winner ?? t[0].clubId; // with title play-offs (or the Clausura), their winner is champion
      const up = ls[i - 1], down = ls[i + 1];
      if (down && l.relegate) for (const r of t.slice(-l.relegate)) moves[r.clubId] = { to: down.id, dir: 'relegated' };
      if (up) {
        for (const r of t.filter((x) => !s.clubs[x.clubId].reserve).slice(0, l.promote)) moves[r.clubId] = { to: up.id, dir: 'promoted' };
        const po = s.cups[`po-${l.id}`]?.winner;
        if (po) moves[po] = { to: up.id, dir: 'promoted' };
      }
    });
  }
  return { moves, champions };
}

/** Next season's continental places and super cup pairings. First season: by reputation. */
export function qualifiers(s: GameState, firstSeason = false, real?: Record<string, string[]>) {
  const q: Record<string, string[]> = {};
  const taken = new Set<string>();
  const order = (country: string) => {
    const l = topLeague(s, country);
    if (!l) return [];
    return firstSeason ? clubsInLeague(s, l.id).sort(byRep(s)) : leagueTableOf(s, l.id).map((r) => r.clubId);
  };
  const mainCupWinner = (country: string) => {
    const cup = s.world.cups.find((c) => c.country === country && c.main);
    return firstSeason || !cup ? undefined : s.cups[cup.id]?.winner;
  };
  const used: Record<string, number> = {};
  for (const k of [...s.world.continental].sort((a, b) => a.rank - b.rank)) {
    q[k.id] = [];
    for (const [country, n] of Object.entries(k.places)) {
      // the first season can start from the real entrants (world file); places left over go by reputation
      const top = topLeague(s, country)?.id;
      const fixed = firstSeason ? (real?.[k.id] ?? []).filter((id) => s.clubs[id]?.country === country && s.clubs[id].league === top && !taken.has(id)) : [];
      const list = fixed.length ? [...fixed, ...order(country).filter((id) => !fixed.includes(id))] : order(country);
      const winner = k.cupWinners ? mainCupWinner(country) : undefined;
      if (winner && !taken.has(winner)) { q[k.id].push(winner); taken.add(winner); }
      let i = fixed.length ? 0 : used[country] ?? 0;
      let added = winner && q[k.id].includes(winner) ? 1 : 0;
      while (added < n && i < list.length) { const id = list[i++]; if (!taken.has(id)) { q[k.id].push(id); taken.add(id); added++; } }
      if (!fixed.length) used[country] = i; // (with real entrants, `taken` keeps the next competition from repeating a club)
    }
  }
  for (const country of s.world.countries) {
    const list = order(country.id);
    if (!list.length) continue;
    const w = mainCupWinner(country.id);
    q[`sc-${country.id}`] = [list[0], w && w !== list[0] ? w : list[1]];
  }
  return q;
}

export type { LeagueDef };

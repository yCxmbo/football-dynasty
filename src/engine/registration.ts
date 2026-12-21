/* Squad registration, modelled on the real rules of each league and competition (as best known, around 2025; the
   rules are data on each league and continental definition, so a world file can change them).
     Premier League      25 players aged 21 or over, at most 17 of them not homegrown (8 places kept for players
                         trained for 3 seasons in England or Wales between 15 and 21); under-21s are free
     EFL                 25 players aged 21 or over; under-21s are free
     LaLiga              25-man squad, at most 3 non-EU players
     Serie A             25 players aged 22 or over, 8 places kept for locally trained players, at least 4 of
                         them trained at the club; under-22s are free
     Bundesliga          no limit on numbers, but at least 8 locally trained players, 4 of them club-trained
     Ligue 1             at most 4 non-EU players
     Süper Lig           at most 14 foreign players
     Saudi Pro League    at most 10 foreign players, 8 of them on the pitch at once
     Brasileirão         at most 9 foreign players in a matchday squad
     Liga Profesional    at most 6 foreign players, 5 on the pitch at once
     MLS                 30-man roster, 8 international slots, at most 3 designated players
     UEFA club competitions  List A of 25 with 8 places for locally trained players (at least 4 trained at the
                         club); List B (free): under-21s with two seasons at the club since they were 15
   Your club registers its lists in each transfer window; when the window closes they are frozen (completed or
   trimmed automatically if they break a rule), and a player not registered can't play in that competition until
   the next window. Computer-run clubs always register their best valid list. Training history ("homegrown") is
   counted season by season for players aged 15 to 21; for players in the starting database it is estimated
   from nationality and age. */
import { squadOf } from './index';
import { available, fitFor, slotsOf, type Formation } from './match';
import { POS_GROUP } from './ratings';
import type { GameState, Player } from './types';

export interface RegRules {
  /** A short name for the rules, e.g. "Premier League squad rules". */
  name: string;
  /** At most this many registered players (those not free under youthAge / listB). */
  max?: number;
  /** Players younger than this don't need registering. */
  youthAge?: number;
  /** UEFA List B: under-21s with two seasons at the club since 15 don't need registering. */
  listB?: boolean;
  /** Places kept for locally trained players (others may fill at most max − localPlaces). */
  localPlaces?: number;
  /** At least this many locally trained players must be registered (no places kept). */
  localMin?: number;
  /** Of the locally trained, at least this many trained at the club itself. */
  clubMin?: number;
  /** Who counts as locally trained: trained in the country (default) or at the club only. */
  local?: 'country' | 'club';
  nonEUMax?: number;
  foreignMax?: number;
  foreignOnPitchMax?: number;
  foreignMatchdayMax?: number;
  /** Designated players: wages over dpWage a week; at most dpMax. */
  dpMax?: number; dpWage?: number;
}

/** The real rules, by league or competition id (the real-world database attaches them). */
export const REAL_RULES: Record<string, RegRules> = {
  eng1: { name: 'Premier League squad rules', max: 25, youthAge: 21, localPlaces: 8 },
  eng2: { name: 'EFL squad rules', max: 25, youthAge: 21 },
  eng3: { name: 'EFL squad rules', max: 25, youthAge: 21 },
  esp1: { name: 'LaLiga squad rules', max: 25, nonEUMax: 3 },
  ita1: { name: 'Serie A squad rules', max: 25, youthAge: 22, localPlaces: 8, clubMin: 4 },
  ger1: { name: 'Bundesliga squad rules', localMin: 8, clubMin: 4 },
  fra1: { name: 'Ligue 1 squad rules', nonEUMax: 4 },
  tur1: { name: 'Süper Lig squad rules', foreignMax: 14 },
  ksa1: { name: 'Saudi Pro League squad rules', foreignMax: 10, foreignOnPitchMax: 8 },
  bra1: { name: 'Brasileirão squad rules', foreignMatchdayMax: 9 },
  arg1: { name: 'Liga Profesional squad rules', foreignMax: 6, foreignOnPitchMax: 5 },
  usa1: { name: 'MLS roster rules', max: 30, foreignMax: 8, dpMax: 3, dpWage: 12_500 },
  ucl: { name: 'UEFA squad lists', max: 25, localPlaces: 8, clubMin: 4, listB: true },
  uel: { name: 'UEFA squad lists', max: 25, localPlaces: 8, clubMin: 4, listB: true },
  uecl: { name: 'UEFA squad lists', max: 25, localPlaces: 8, clubMin: 4, listB: true },
};
/** The fictional world's top league follows English-style rules. */
export const DEFAULT_RULES: RegRules = { name: 'Squad rules', max: 25, youthAge: 21, localPlaces: 8 };

/* ---------- nationality ---------- */
const EU = new Set(['AUT', 'BEL', 'BUL', 'CRO', 'CYP', 'CZE', 'DEN', 'EST', 'FIN', 'FRA', 'GER', 'GRE', 'HUN', 'IRL', 'ITA', 'LVA', 'LTU', 'LUX', 'MLT', 'NED', 'POL', 'POR', 'ROU', 'SVK', 'SVN', 'ESP', 'SWE']);
/** Nationalities that count as domestic in a country (England's homegrown rule counts Wales; MLS counts Canada). */
const DOMESTIC: Record<string, string[]> = { eng: ['ENG', 'WAL'], esp: ['ESP'], ita: ['ITA'], ger: ['GER'], fra: ['FRA'], por: ['POR'], ned: ['NED'], bel: ['BEL'], tur: ['TUR'], sco: ['SCO'], bra: ['BRA'], arg: ['ARG'], usa: ['USA', 'CAN'], ksa: ['KSA'], mex: ['MEX'] };
const domesticCodes = (country: string) => DOMESTIC[country] ?? [country.toUpperCase()];
export const isDomestic = (p: Player, country: string) => domesticCodes(country).includes(p.nationality);
export const isEU = (p: Player) => EU.has(p.nationality);

/* ---------- training history ---------- */
const hash = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
/** Seasons trained (aged 15–21) at a club, or in a country ('@' + country id). Estimated for players with no record. */
export function trainedSeasons(s: GameState, p: Player, key: string): number {
  if (p.trained) return p.trained[key] ?? 0;
  const club = s.clubs[p.clubId];
  if (!club) return 0;
  if (key.startsWith('@')) return isDomestic(p, key.slice(1)) ? 3 : 0;
  if (key !== p.clubId || !isDomestic(p, club.country)) return 0;
  // a domestic youngster at a club has usually come through its academy; older players sometimes
  return p.age <= 23 || p.squad !== 'First team' || hash(p.id) % 100 < 15 ? 3 : 0;
}
export const clubTrained = (s: GameState, p: Player, clubId: string) => trainedSeasons(s, p, clubId) >= 3;
export const countryTrained = (s: GameState, p: Player, country: string) => trainedSeasons(s, p, '@' + country) >= 3 || clubTrained(s, p, p.clubId) && s.clubs[p.clubId]?.country === country;

/** Season's turn: players aged 15 to 21 add a season at their club and in its country. */
export function noteTrainingSeason(s: GameState) {
  for (const id in s.players) {
    const p = s.players[id], club = s.clubs[p.clubId];
    if (!club || p.age < 15 || p.age > 21) continue;
    if (!p.trained) { // start from the estimate, so a starting player's past isn't lost
      const t: Record<string, number> = {};
      const c = trainedSeasons(s, p, p.clubId), n = trainedSeasons(s, p, '@' + club.country);
      if (c) t[p.clubId] = c; if (n) t['@' + club.country] = n;
      p.trained = t;
    }
    p.trained[p.clubId] = (p.trained[p.clubId] ?? 0) + 1;
    p.trained['@' + club.country] = (p.trained['@' + club.country] ?? 0) + 1;
  }
}

/* ---------- rules for a competition ---------- */
/** The registration rules of a league or competition, if it has any. */
export function rulesFor(s: GameState, comp: string): RegRules | undefined {
  const l = s.world.leagues.find((x) => x.id === comp);
  if (l) return l.registration ?? (s.world.source === 'real' ? REAL_RULES[comp] : l.tier === 1 ? DEFAULT_RULES : undefined);
  const c = s.world.continental.find((x) => x.id === comp);
  if (c) return c.registration ?? (s.world.source === 'real' ? REAL_RULES[comp] : undefined);
  return undefined;
}

/** Whether a player needs no registration (young enough). */
export function isFree(s: GameState, p: Player, r: RegRules, clubId: string) {
  if (r.youthAge && p.age < r.youthAge) return true;
  if (r.listB && p.age < 21 && trainedSeasons(s, p, clubId) >= 2) return true;
  return false;
}

interface Counts { total: number; local: number; club: number; nonEU: number; foreign: number; dp: number; qualifyingLocal: number }
function counts(s: GameState, clubId: string, r: RegRules, ps: Player[]): Counts {
  const country = s.clubs[clubId]?.country ?? '';
  let total = 0, local = 0, club = 0, nonEU = 0, foreign = 0, dp = 0;
  for (const p of ps) {
    if (isFree(s, p, r, clubId)) continue;
    total++;
    const ct = clubTrained(s, p, clubId), lt = ct || (r.local !== 'club' && countryTrained(s, p, country));
    if (lt) local++; if (ct) club++;
    if (!isEU(p) && !isDomestic(p, country)) nonEU++;
    if (!isDomestic(p, country)) foreign++;
    if (r.dpWage && p.wage >= r.dpWage) dp++;
  }
  // of the locally trained, only (places − club minimum) may be trained elsewhere in the country
  const assocMax = (r.localPlaces ?? r.localMin ?? 0) - (r.clubMin ?? 0);
  const qualifyingLocal = r.clubMin !== undefined ? Math.min(local, club + Math.max(0, assocMax)) : local;
  return { total, local, club, nonEU, foreign, dp, qualifyingLocal };
}

export interface Check { ok: boolean; lines: Array<{ label: string; have: number; limit: number; bad: boolean; min?: boolean }> }
/** A list checked against the rules: each limit, how many it uses, and whether it is broken. */
export function checkList(s: GameState, clubId: string, r: RegRules, ids: string[]): Check {
  const ps = ids.map((id) => s.players[id]).filter((p): p is Player => !!p);
  const c = counts(s, clubId, r, ps);
  const lines: Check['lines'] = [];
  if (r.max !== undefined) lines.push({ label: 'Registered players', have: c.total, limit: r.max, bad: c.total > r.max });
  if (r.localPlaces !== undefined && r.max !== undefined) lines.push({ label: 'Not locally trained', have: c.total - c.qualifyingLocal, limit: r.max - r.localPlaces, bad: c.total - c.qualifyingLocal > r.max - r.localPlaces });
  if (r.localMin !== undefined) lines.push({ label: 'Locally trained', have: c.qualifyingLocal, limit: r.localMin, bad: c.qualifyingLocal < r.localMin, min: true });
  if (r.clubMin !== undefined && r.localMin !== undefined) lines.push({ label: 'Club-trained', have: c.club, limit: r.clubMin, bad: c.club < r.clubMin, min: true });
  if (r.nonEUMax !== undefined) lines.push({ label: 'Non-EU players', have: c.nonEU, limit: r.nonEUMax, bad: c.nonEU > r.nonEUMax });
  if (r.foreignMax !== undefined) lines.push({ label: 'Foreign players', have: c.foreign, limit: r.foreignMax, bad: c.foreign > r.foreignMax });
  if (r.dpMax !== undefined) lines.push({ label: 'Designated players', have: c.dp, limit: r.dpMax, bad: c.dp > r.dpMax });
  return { ok: !lines.some((l) => l.bad && !l.min), lines };
}

const memo = new WeakMap<GameState, Map<string, { sig: number; era: string; ids: string[]; set: Set<string> }>>();
const idNums = new Map<string, number>();
const idNum = (id: string) => { let n = idNums.get(id); if (n === undefined) { n = hash(id); idNums.set(id, n); } return n; };
/** A cheap fingerprint of who is in a squad (and in its first team). */
const squadSig = (squad: Player[]) => { let x = squad.length; for (const p of squad) x = (x + idNum(p.id) * (p.squad === 'First team' ? 3 : 1)) | 0; return x; };
/** The best valid list from a club's first team: the best players first, skipping anyone who would break a limit
    (players in `keep` go first). Remembered while the squad is unchanged (and refreshed every few weeks). */
export function autoList(s: GameState, clubId: string, r: RegRules, keep: string[] = []): string[] {
  if (keep.length) return buildList(s, clubId, r, keep);
  return autoEntry(s, clubId, r).ids;
}
function autoEntry(s: GameState, clubId: string, r: RegRules) {
  const squad = squadOf(s, clubId), era = `${s.year}:${Math.floor(s.matchday / 8)}`, sig = squadSig(squad);
  let m = memo.get(s);
  if (!m) { m = new Map(); memo.set(s, m); }
  const key = `${clubId}:${r.name}`;
  const hit = m.get(key);
  if (hit && hit.sig === sig && hit.era === era) return hit;
  const ids = buildList(s, clubId, r, []);
  const e = { sig, era, ids, set: new Set(ids) };
  m.set(key, e);
  return e;
}
function buildList(s: GameState, clubId: string, r: RegRules, keep: string[], projected?: readonly Player[]): string[] {
  const country = s.clubs[clubId]?.country ?? '';
  const squad = (projected ?? squadOf(s, clubId)).filter((p) => p.squad === 'First team' && !isFree(s, p, r, clubId));
  const ordered = [...squad.filter((p) => keep.includes(p.id)), ...squad.filter((p) => !keep.includes(p.id)).sort((a, b) => b.ability - a.ability)];
  const assocMax = Math.max(0, (r.localPlaces ?? r.localMin ?? 0) - (r.clubMin ?? 0));
  let total = 0, local = 0, club = 0, nonEU = 0, foreign = 0, dp = 0;
  const out: string[] = [];
  for (const p of ordered) {
    const ct = clubTrained(s, p, clubId), lt = ct || (r.local !== 'club' && countryTrained(s, p, country));
    const ne = !isEU(p) && !isDomestic(p, country), fo = !isDomestic(p, country), d = !!r.dpWage && p.wage >= r.dpWage;
    const t = total + 1, l = local + (lt ? 1 : 0), c = club + (ct ? 1 : 0);
    const q = r.clubMin !== undefined ? Math.min(l, c + assocMax) : l;
    if (r.max !== undefined && t > r.max) continue;
    if (r.localPlaces !== undefined && r.max !== undefined && t - q > r.max - r.localPlaces) continue;
    if (r.nonEUMax !== undefined && nonEU + (ne ? 1 : 0) > r.nonEUMax) continue;
    if (r.foreignMax !== undefined && foreign + (fo ? 1 : 0) > r.foreignMax) continue;
    if (r.dpMax !== undefined && dp + (d ? 1 : 0) > r.dpMax) continue;
    total = t; local = l; club = c; if (ne) nonEU++; if (fo) foreign++; if (d) dp++;
    out.push(p.id);
  }
  return out;
}

/** Project the same registration list the AI will actually use after a
 * signing. Include proposed wages for designated-player limits, allow
 * an incoming player to displace weaker registered players, and never
 * mutate the live roster or its memoized list. */
export function canRegisterRecruit(s: GameState, clubId: string, player: Player, wage: number,
  senior?: readonly Player[]): boolean {
  const league = s.clubs[clubId]?.league;
  const r = league ? rulesFor(s, league) : undefined;
  if (!r || (r.max === undefined && r.nonEUMax === undefined && r.foreignMax === undefined && r.dpMax === undefined)) return true;
  const p: Player = { ...player, squad: 'First team', wage };
  if (isFree(s, p, r, clubId)) return true;
  const roster = (senior ?? squadOf(s, clubId)).filter(q => q.id !== p.id && q.squad === 'First team');
  return buildList(s, clubId, r, [], [...roster, p]).includes(p.id);
}

/* ---------- lists and eligibility ---------- */
const listKey = (comp: string, clubId: string) => `${comp}:${clubId}`;
/** A club's registered list for a competition: your frozen list, or (computer-run clubs, or before your first
    window closes) the best valid list. */
export function listFor(s: GameState, comp: string, clubId: string): string[] | undefined {
  const r = rulesFor(s, comp);
  if (!r) return undefined;
  return s.registration?.[listKey(comp, clubId)] ?? autoList(s, clubId, r);
}
/** Saves your list (the rules are checked by the caller). */
export function setList(s: GameState, comp: string, clubId: string, ids: string[]) { (s.registration ??= {})[listKey(comp, clubId)] = [...ids]; }

/** A test of who can play for a club in a competition, worked out once (for picking a whole side). */
export function playable(s: GameState, comp: string, clubId: string): (p: Player) => boolean {
  const r = rulesFor(s, comp);
  if (!r || (r.max === undefined && r.nonEUMax === undefined && r.foreignMax === undefined && r.dpMax === undefined)) return () => true;
  const mine = s.registration?.[listKey(comp, clubId)];
  const set = mine ? new Set(mine) : autoEntry(s, clubId, r).set;
  return (p) => set.has(p.id) || isFree(s, p, r, clubId);
}

/** Can this player play in this competition? */
export function canPlay(s: GameState, p: Player, comp: string, clubId = p.clubId): boolean {
  const r = rulesFor(s, comp);
  if (!r || isFree(s, p, r, clubId)) return true;
  if (r.max === undefined && r.nonEUMax === undefined && r.foreignMax === undefined && r.dpMax === undefined) return true; // no list to be on
  const mine = s.registration?.[listKey(comp, clubId)];
  return mine ? mine.includes(p.id) : autoEntry(s, clubId, r).set.has(p.id);
}

/** The competitions a club registers for: its league and any continental competition it is in. */
export function compsFor(s: GameState, clubId: string): string[] {
  const out: string[] = [];
  const l = s.clubs[clubId]?.league;
  if (l && rulesFor(s, l)) out.push(l);
  for (const c of s.world.continental) if ((s.qualified[c.id] ?? []).includes(clubId) && rulesFor(s, c.id)) out.push(c.id);
  return out;
}

/** At a window's close: your lists are frozen, completed or trimmed if they break a rule. Returns what changed. */
export function freezeLists(s: GameState, clubId: string): string[] {
  const notes: string[] = [];
  for (const comp of compsFor(s, clubId)) {
    const r = rulesFor(s, comp)!;
    if (r.max === undefined && r.nonEUMax === undefined && r.foreignMax === undefined && r.dpMax === undefined) continue;
    // your choices first, then the best of the rest while there is room
    const had = (s.registration?.[listKey(comp, clubId)] ?? []).filter((id) => s.players[id]?.clubId === clubId && !isFree(s, s.players[id], r, clubId));
    const valid = autoList(s, clubId, r, had);
    setList(s, comp, clubId, valid);
    const out = squadOf(s, clubId).filter((p) => p.squad === 'First team' && !isFree(s, p, r, clubId) && !valid.includes(p.id));
    notes.push(`${r.name}: ${valid.length} registered${out.length ? `; not registered: ${out.map((p) => p.name).join(', ')}` : ''}.`);
  }
  return notes;
}

/* ---------- match day ---------- */
/** A side's eleven for a match, with anyone not registered (or over an on-pitch limit) replaced by the best
    eligible player for the slot. */
export function eligibleEleven(s: GameState, clubId: string, comp: string, ids: string[], formation: Formation): string[] {
  const r = rulesFor(s, comp);
  if (!r) return ids;
  const country = s.clubs[clubId]?.country ?? '';
  const ok = playable(s, comp, clubId);
  // the usual case: everyone registered and no on-pitch limit
  if (r.foreignOnPitchMax === undefined && ids.every((id) => !s.players[id] || ok(s.players[id]))) return ids;
  const slots = slotsOf(formation);
  const pool = squadOf(s, clubId).filter((p) => p.squad === 'First team' && available(p) && ok(p));
  const used = new Set(ids.filter((id) => s.players[id] && ok(s.players[id])));
  let out = ids.map((id, i) => {
    if (used.has(id)) return id;
    const rep = pool.filter((x) => !used.has(x.id)).sort((a, b) => b.ability * fitFor(b, slots[i]) - a.ability * fitFor(a, slots[i]))[0];
    if (!rep) return id;
    used.add(rep.id);
    return rep.id;
  });
  if (r.foreignOnPitchMax !== undefined) {
    const foreign = () => out.filter((id) => s.players[id] && !isDomestic(s.players[id], country));
    while (foreign().length > r.foreignOnPitchMax) {
      // swap the weakest foreign starter for the best domestic one who can play his slot
      const worst = foreign().sort((a, b) => s.players[a].ability - s.players[b].ability)[0];
      const i = out.indexOf(worst);
      const rep = pool.filter((x) => !out.includes(x.id) && isDomestic(x, country) && POS_GROUP[x.pos] !== 'GK' === (POS_GROUP[s.players[worst].pos] !== 'GK'))
        .sort((a, b) => b.ability * fitFor(b, slots[i]) - a.ability * fitFor(a, slots[i]))[0];
      if (!rep) break;
      out = out.map((id) => (id === worst ? rep.id : id));
    }
  }
  return out;
}

/** A bench that keeps to the matchday squad's foreign limit (and only registered players). */
export function eligibleBench(s: GameState, clubId: string, comp: string, xi: string[], bench: Player[]): Player[] {
  const r = rulesFor(s, comp);
  if (!r) return bench;
  const country = s.clubs[clubId]?.country ?? '';
  const ok = playable(s, comp, clubId);
  let foreign = xi.filter((id) => s.players[id] && !isDomestic(s.players[id], country)).length;
  return bench.filter((p) => {
    if (!ok(p)) return false;
    if (r.foreignMatchdayMax !== undefined && !isDomestic(p, country)) { if (foreign >= r.foreignMatchdayMax) return false; foreign++; }
    return true;
  });
}

/** For a transfer: whether signing this player would break one of your clubs' registration limits. */
export function registrationWarning(s: GameState, p: Player, clubId = s.userClubId): string | undefined {
  for (const comp of compsFor(s, clubId)) {
    const r = rulesFor(s, comp)!;
    if (isFree(s, p, r, clubId)) continue;
    const country = s.clubs[clubId]?.country ?? '';
    const list = listFor(s, comp, clubId) ?? [];
    const ps = list.map((id) => s.players[id]).filter(Boolean);
    const nonEU = ps.filter((x) => !isEU(x) && !isDomestic(x, country)).length, foreign = ps.filter((x) => !isDomestic(x, country)).length;
    if (r.nonEUMax !== undefined && !isEU(p) && !isDomestic(p, country) && nonEU >= r.nonEUMax) return `He would be non-EU player number ${nonEU + 1} under the ${r.name} (the limit is ${r.nonEUMax}): someone would have to leave the list.`;
    if (r.foreignMax !== undefined && !isDomestic(p, country) && foreign >= r.foreignMax) return `He would be foreign player number ${foreign + 1} under the ${r.name} (the limit is ${r.foreignMax}): someone would have to leave the list.`;
    if (r.max !== undefined && list.length >= r.max) return `Your list under the ${r.name} is full (${r.max}): someone would have to leave it for him to play.`;
  }
  return undefined;
}

/** The registration rules in one line (for the Squad screen), e.g. "25 players aged 21+, 8 places kept for homegrown". */
export function describeRules(r: RegRules): string[] {
  const out: string[] = [];
  if (r.max !== undefined) out.push(r.youthAge ? `${r.max} players aged ${r.youthAge} or over; younger players are free` : `${r.max} players`);
  if (r.listB) out.push('under-21s with two seasons at the club are free (List B)');
  if (r.localPlaces !== undefined) out.push(`${r.localPlaces} places kept for locally trained players${r.clubMin ? `, at least ${r.clubMin} of them trained at the club` : ''}`);
  if (r.localMin !== undefined) out.push(`at least ${r.localMin} locally trained players${r.clubMin ? `, ${r.clubMin} of them trained at the club` : ''}`);
  if (r.nonEUMax !== undefined) out.push(`at most ${r.nonEUMax} non-EU players`);
  if (r.foreignMax !== undefined) out.push(`at most ${r.foreignMax} foreign players`);
  if (r.foreignOnPitchMax !== undefined) out.push(`at most ${r.foreignOnPitchMax} foreign players on the pitch`);
  if (r.foreignMatchdayMax !== undefined) out.push(`at most ${r.foreignMatchdayMax} foreign players in a matchday squad`);
  if (r.dpMax !== undefined) out.push(`at most ${r.dpMax} designated players`);
  return out;
}

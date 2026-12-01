/* The built-in real-world database: 15 countries' leagues (England with three divisions, twelve more with two), their cups,
   continental competitions, and notable players as of the start of 2025/26, moved on to 2026/27 by season2026.ts. Ratings are estimates. */
import { WORLD_FORMAT, WORLD_VERSION, type ClubDef, type PlayerDef, type WorldDef } from '../../engine/worlddef';
import { ENGLAND } from './england';
import { SPAIN } from './spain';
import { ITALY } from './italy';
import { GERMANY } from './germany';
import { FRANCE } from './france';
import { PORTUGAL, NETHERLANDS, BELGIUM, TURKEY, SCOTLAND } from './smaller';
import { BRAZIL, ARGENTINA, USA, MEXICO } from './americas';
import { SAUDI } from './saudi';
import { EUROPE_REST, SOUTH_AMERICA_REST, ASIA_REST } from './fillers';
import type { RC, RCountry, RFillers } from './types';
import { REAL_RIVALRIES } from '../../engine/rivalries';
import { REAL_REFEREES } from './referees';
import { PROSPECTS } from './prospects2026';
import { CONTRACTS, OWNER_FUNDING } from './contracts2026';
import { REVENUE } from './revenue2026';
import { COACHES, QUALIFIED, LEAGUE_CHANGES, LEAGUE_MOVES, LOAN_TERMS, LOANS, NEW, NEW_CLUBS, RATINGS, SALES } from './season2026';

export const REAL_COUNTRIES: RCountry[] = [ENGLAND, SPAIN, ITALY, GERMANY, FRANCE, PORTUGAL, NETHERLANDS, BELGIUM, TURKEY, SCOTLAND, BRAZIL, ARGENTINA, USA, SAUDI, MEXICO];
const FILLERS: RFillers[] = [EUROPE_REST, SOUTH_AMERICA_REST, ASIA_REST];

let cached: WorldDef | null = null;
const key = (name: string, nationality: string) => `${name}|${nationality}`;
const KNOWN = new Set<string>();

const TIER = new Map(REAL_COUNTRIES.flatMap((k) => k.leagues.map((l) => [l.id, l.tier] as [string, number])));
const tierOf = (league: string) => TIER.get(league) ?? 9;

/** Problems found applying the 2026/27 changes (names or clubs not in the data); a test checks it is empty. */
export const SEASON_PROBLEMS: string[] = [];
function applySeason2026(clubs: ClubDef[], players: PlayerDef[], seen: Set<string>) {
  const clubIds = new Set(clubs.map((c) => c.id));
  // players are found by name; a name two players share needs their nationality too: "Luis Suárez (URU)"
  const byName = new Map<string, PlayerDef[]>();
  const index = (p: PlayerDef) => { const l = byName.get(p.name); if (l) l.push(p); else byName.set(p.name, [p]); };
  players.forEach(index);
  const drop = new Set<PlayerDef>();
  const find = (ref: string, what: string) => {
    const m = /^(.*) \(([A-Z]{3})\)$/.exec(ref);
    const list = (byName.get(m ? m[1] : ref) ?? []).filter((p) => !m || p.nationality === m[2]);
    if (list.length === 1) return list[0];
    SEASON_PROBLEMS.push(list.length ? `${what}: ${ref} is more than one player; add the nationality, e.g. "${ref} (${list[0].nationality})"` : `${what}: ${ref} is not in the database`);
    return undefined;
  };
  const club = (id: string | null, what: string) => { if (id !== null && !clubIds.has(id)) { SEASON_PROBLEMS.push(`${what}: no club ${id}`); return false; } return true; };
  for (const [id, league] of LEAGUE_MOVES) if (!KNOWN.has(id) || (league !== null && !TIER.has(league))) SEASON_PROBLEMS.push(`league move: ${id} → ${league}`);
  for (const [club_, [name, pos, age, overall, nationality, potential]] of [...NEW, ...PROSPECTS]) {
    if (!club(club_, `new ${name}`)) continue;
    if (seen.has(key(name, nationality))) { SEASON_PROBLEMS.push(`new: ${name} (${nationality}) is already in the database`); continue; }
    const p: PlayerDef = { name, club: club_, pos, age, overall, nationality, ...(potential ? { potential } : {}) };
    players.push(p); index(p); seen.add(key(name, nationality));
  }
  for (const [name, to] of SALES) {
    const p = find(name, 'sale');
    if (!p || !club(to, `sale ${name}`)) continue;
    if (to === null) drop.add(p); else p.club = to;
  }
  for (const [name, from, to, obligation] of LOANS) {
    const p = find(name, 'loan');
    if (!p || !club(from, `loan ${name}`) || !club(to, `loan ${name}`)) continue;
    if (to === null) { drop.add(p); continue; } // on loan at a club the game doesn't have: away for the season
    p.club = to; p.loanFrom = from;
    if (obligation === true) p.loanObligation = true;
    else if (obligation) { if (obligation.obligation) p.loanObligation = obligation.obligation; if (obligation.option) p.loanOption = obligation.option; }
  }
  for (const [name, t] of Object.entries(LOAN_TERMS)) {
    const p = find(name, 'loan terms');
    if (!p) continue;
    if (!p.loanFrom) { SEASON_PROBLEMS.push(`loan terms: ${name} is not on loan`); continue; }
    if (t.obligation) p.loanObligation = t.obligation;
    if (t.option) p.loanOption = t.option;
  }
  const byId = new Map(clubs.map((c) => [c.id, c]));
  for (const [id, name, nationality] of COACHES) { const c = byId.get(id); if (c) c.manager = { name, nationality }; else SEASON_PROBLEMS.push(`coach: no club ${id}`); }
  for (const [name, overall, potential] of RATINGS) { const p = find(name, 'rating'); if (p) { p.overall = overall; if (potential) p.potential = potential; } }
  for (const [id, [, , , commercial]] of Object.entries(REVENUE)) { const c = byId.get(id); if (c) c.commercial = commercial; else SEASON_PROBLEMS.push(`revenue: no club ${id}`); }
  for (const [id, perWeek] of Object.entries(OWNER_FUNDING)) { const c = byId.get(id); if (c) c.ownerFunding = perWeek; else SEASON_PROBLEMS.push(`owner funding: no club ${id}`); }
  for (const [name, wage, end, bonus, clause] of CONTRACTS) {
    const p = find(name, 'contract');
    if (!p) continue;
    if (wage !== null) p.wage = wage;
    if (end !== null) p.contractEnd = end;
    if (bonus) p.bonus = bonus;
    if (clause) p.releaseClause = clause;
  }
  if (drop.size) { const kept = players.filter((p) => !drop.has(p)); players.length = 0; players.push(...kept); }
}

/** Converts the compact data to a world file. Club ids are prefixed with the country so they stay unique. */
export function realWorld(): WorldDef {
  if (cached) return cached;
  const clubs: ClubDef[] = [], players: PlayerDef[] = [];
  const seen = new Set<string>();
  const movedTo = new Map(LEAGUE_MOVES);
  const addClub = (country: string, rc: RC, league0?: string) => {
    const id = `${country}-${rc.id}`;
    KNOWN.add(id);
    if (league0 && movedTo.get(id) === null) return id; // left the divisions the game has (no named players)
    const league = league0 && movedTo.get(id) ? movedTo.get(id)! : league0;
    // promoted and relegated clubs' standing moves with them (as the game does at the season's turn)
    const rep = league0 && league !== league0 ? rc.rep + (tierOf(league!) < tierOf(league0) ? 4 : -4) : rc.rep;
    clubs.push({ id, name: rc.name, short: rc.short, country, league, reputation: rep, stadium: rc.st, capacity: rc.cap, colours: rc.col, ...(rc.reserve ? { reserve: true } : {}) });
    for (const [name, pos, age, overall, nationality, potential] of rc.p ?? []) {
      // a 0 marks a player listed at his former club; the same name and nationality is the same player listed twice,
      // but two players may share a name (Luis Suárez of Uruguay and of Colombia)
      if (!overall || seen.has(key(name, nationality))) continue;
      seen.add(key(name, nationality));
      players.push({ name, club: id, pos, age: age + 1, overall, nationality, ...(potential ? { potential } : {}) }); // ages as of 2026/27
    }
    return id;
  };
  for (const k of REAL_COUNTRIES) for (const l of k.leagues) for (const rc of l.clubs) addClub(k.id, rc, l.id);
  for (const [country, league, rc] of NEW_CLUBS) addClub(country, rc, league);
  const fill: Record<string, string[]> = {};
  for (const f of FILLERS) fill[f.id] = [...f.clubs].sort((a, b) => b.rep - a.rep).map((rc) => addClub(f.id, rc));
  applySeason2026(clubs, players, seen);
  const leagues = REAL_COUNTRIES.flatMap((k) => k.leagues.map(({ clubs: _c, ...l0 }) => { const l = { ...l0, ...LEAGUE_CHANGES[l0.id] }; return { ...l, country: k.id, playoff: l.playoff ?? null }; }));
  // the real entrants come first among the fillers too (clubs from countries without their own leagues here)
  const realFirst = (comp: string, list: string[]) => [...(QUALIFIED[comp] ?? []).filter((id) => list.includes(id)), ...list.filter((id) => !(QUALIFIED[comp] ?? []).includes(id))];
  cached = {
    format: WORLD_FORMAT, version: WORLD_VERSION, name: 'Real world 2026/27', startYear: 2026,
    countries: [...REAL_COUNTRIES.map((k) => ({ id: k.id, name: k.name, superCup: k.superCup })), ...FILLERS.map((f) => ({ id: f.id, name: f.name }))],
    leagues,
    cups: REAL_COUNTRIES.flatMap((k) => k.cups.map((cup) => ({ ...cup, country: k.id }))),
    continental: [
      { id: 'ucl', name: 'UEFA Champions League', short: 'Champions League', rank: 1, size: 36, format: 'league', places: { eng: 4, esp: 4, ita: 4, ger: 4, fra: 3, por: 2, ned: 2, bel: 1, tur: 1, sco: 1 }, fillers: realFirst('ucl', fill.eur) },
      { id: 'uel', name: 'UEFA Europa League', short: 'Europa League', rank: 2, size: 36, format: 'league', places: { eng: 2, esp: 2, ita: 2, ger: 2, fra: 2, por: 2, ned: 2, bel: 2, tur: 2, sco: 1 }, cupWinners: true, fillers: realFirst('uel', fill.eur) },
      { id: 'lib', name: 'Copa Libertadores', short: 'Libertadores', rank: 1, size: 16, places: { bra: 6, arg: 6 }, fillers: realFirst('lib', fill.sam) },
      { id: 'nacc', name: 'CONCACAF Champions Cup', short: 'Champions Cup', rank: 1, size: 16, places: { mex: 8, usa: 8 } },
      { id: 'acl', name: 'AFC Champions League Elite', short: 'ACL Elite', rank: 1, size: 16, places: { ksa: 4 }, fillers: realFirst('acl', fill.asi) },
    ],
    clubs, players,
    firstQualified: QUALIFIED,
    rivalries: REAL_RIVALRIES,
    referees: REAL_REFEREES,
  };
  return cached;
}

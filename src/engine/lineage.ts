/* Football families and former players. Notable players who retire anywhere in the world are remembered (former
   pros). Years later they come back: as candidates in your staff market (judged from how they played, like your
   own legends; one who made his name at your derby rival isn't welcome with your fans), and into management.
   New youngsters can be family: the son of a former pro of the same country, or the younger brother of a player
   making his way. A son carries his father's name, often his position, and some of his talent. */
import { legendRole, type Legend } from './legends';
import { nameFor } from './namepools';
import { pName } from './namesakes';
import { derbyName } from './rivalries';
import type { Rng } from './rng';
import type { StaffMember } from './staff';
import type { GameState, Player } from './types';
import type { Position } from './ratings';

export interface FormerPro extends Legend { pos: Position; ability: number; /** Moved into management. */ managing?: boolean; /** Sons who have come through an academy. */ sons?: number }
export interface Kin { relation: 'son' | 'brother'; name: string; /** The relative, while he's still a player. */ id?: string; /** The club he made his name at. */ club?: string }

const MAX_PROS = 300;
const totalApps = (p: Player) => p.career.reduce((a, c) => a + c.apps, 0) + p.current.apps;

/** The club a player made his name at: where he played most games. */
function mainClub(s: GameState, p: Player): { club: string; clubId: string; apps: number; goals: number } {
  const at = new Map<string, { apps: number; goals: number }>();
  const add = (club: string, apps: number, goals: number) => { const k = club.replace(' (loan)', ''); const x = at.get(k) ?? { apps: 0, goals: 0 }; x.apps += apps; x.goals += goals; at.set(k, x); };
  for (const c of p.career) add(c.club, c.apps, c.goals);
  if (s.clubs[p.clubId]) add(s.clubs[p.clubId].name, p.current.apps, p.current.goals);
  const best = [...at.entries()].sort((a, b) => b[1].apps - a[1].apps)[0];
  const club = best?.[0] ?? s.clubs[p.clubId]?.name ?? '';
  const clubId = Object.values(s.clubs).find((c) => c.name === club)?.id ?? p.clubId;
  return { club, clubId, apps: best?.[1].apps ?? 0, goals: best?.[1].goals ?? 0 };
}

/** Called for every player about to retire: a notable one is remembered. */
export function rememberRetiree(s: GameState, p: Player) {
  const apps = totalApps(p);
  if (apps < 250 && p.ability < 125 && !(p.awards?.length) && (p.intl?.caps ?? 0) < 20) return;
  const m = mainClub(s, p);
  const keep = ['Leadership', 'Determination', 'Decisions', 'Teamwork', 'Vision', 'Anticipation', 'Work Rate', 'Composure'];
  const attrs = Object.fromEntries(keep.map((k) => [k, p.attributes[k] ?? 10]));
  const pros = (s.formerPros ??= []);
  pros.unshift({ name: p.name, nationality: p.nationality, clubId: m.clubId, club: m.club, apps: m.apps, goals: m.goals, retired: s.year, attrs, awards: p.awards?.length ?? 0, pos: p.pos, ability: p.ability });
  if (pros.length > MAX_PROS) {
    // keep the most notable, favouring the recently retired
    const score = (f: FormerPro) => f.apps + f.awards * 100 + f.ability * 2 - (s.year - f.retired) * 20;
    pros.sort((a, b) => score(b) - score(a));
    pros.length = MAX_PROS;
  }
}

/** Former pros in your staff market this summer (up to three, retired one to twenty years ago, none already on your staff or a club legend's place). */
export function formerProCandidates(s: GameState, wage: (r: number) => number, rng: Rng): StaffMember[] {
  const hired = new Set(Object.values(s.staff ?? {}).map((m) => m?.name));
  const legends = new Set((s.legends ?? []).map((l) => l.name));
  const pool = (s.formerPros ?? []).filter((f) => f.retired < s.year && s.year - f.retired <= 20 && !f.managing && !hired.has(f.name) && !legends.has(f.name));
  const picks: FormerPro[] = [];
  while (picks.length < 3 && pool.length) picks.push(pool.splice(Math.floor(rng.next() * pool.length), 1)[0]);
  return picks.map((f, i) => {
    const { role, rating } = legendRole(f);
    const rival = f.clubId !== s.userClubId && !!derbyName(s, s.userClubId, f.clubId);
    return { id: `fp${s.year}-${i}`, name: f.name, nationality: f.nationality, age: 35 + (s.year - f.retired), role, rating, wage: wage(rating), formerPro: f.club, ...(f.clubId === s.userClubId ? { legend: true } : {}), ...(rival ? { rival: true } : {}) };
  });
}

/** Each summer, now and then, a former pro with a head for it moves into management (computer-run clubs). */
export function prosIntoManagement(s: GameState, rng: Rng, appoint: (f: FormerPro) => void) {
  for (const f of s.formerPros ?? []) {
    const age = s.year - f.retired;
    if (f.managing || age < 2 || age > 10) continue;
    const head = (f.attrs.Leadership ?? 10) + (f.attrs.Decisions ?? 10);
    if (head < 26 || !rng.chance(0.08)) continue;
    f.managing = true;
    appoint(f);
  }
}

/* ---------- families ---------- */
const surname = (name: string) => { const t = name.split(' '); return t.length > 1 ? t.slice(1).join(' ') : undefined; };
const firstName = (name: string) => name.split(' ')[0];
const JUNIOR = new Set(['BRA', 'POR']);

export interface KinPool { sons: Map<string, FormerPro[]>; brothers: Map<string, Player[]> }
/** Built once per intake: former pros by nationality, and established young players by nationality. */
export function kinPool(s: GameState): KinPool {
  const sons = new Map<string, FormerPro[]>(), brothers = new Map<string, Player[]>();
  for (const f of s.formerPros ?? []) if (s.year - f.retired >= 6) sons.set(f.nationality, [...(sons.get(f.nationality) ?? []), f]);
  for (const p of Object.values(s.players)) {
    if (p.squad !== 'First team' || p.age < 20 || p.age > 30 || p.ability < 115 || p.kin || !s.clubs[p.clubId] || !surname(p.name)) continue;
    brothers.set(p.nationality, [...(brothers.get(p.nationality) ?? []), p]);
  }
  return { sons, brothers };
}

export interface KinPick { kin: Kin; nationality: string; family: string; pos?: Position; paBonus: number }
/** Now and then a youngster is family. Decided before he's made (it sets his nationality and maybe his position). */
export function pickKin(s: GameState, rng: Rng, pool: KinPool, nationality: string): KinPick | undefined {
  const roll = rng.next();
  if (roll < 0.05) {
    const fathers = (pool.sons.get(nationality) ?? []).filter((f) => (f.sons ?? 0) < 2);
    if (!fathers.length) return undefined;
    const f = fathers[Math.floor(rng.next() * fathers.length)];
    const fam = surname(f.name) ?? (JUNIOR.has(f.nationality) ? `${f.name} Júnior` : undefined);
    if (!fam) return undefined;
    f.sons = (f.sons ?? 0) + 1;
    return { kin: { relation: 'son', name: f.name, club: f.club }, nationality: f.nationality, family: fam, pos: rng.chance(0.5) ? f.pos : undefined, paBonus: Math.round(Math.max(0, f.ability - 110) / 4) + rng.int(0, 8) };
  }
  if (roll < 0.09) {
    const bros = pool.brothers.get(nationality) ?? [];
    if (!bros.length) return undefined;
    const b = bros[Math.floor(rng.next() * bros.length)];
    const fam = surname(b.name)!;
    return { kin: { relation: 'brother', name: b.name, id: b.id, club: s.clubs[b.clubId]?.name }, nationality: b.nationality, family: fam, paBonus: rng.int(0, 6) };
  }
  return undefined;
}

/** Gives a freshly made youngster his family's name and talent. */
export function applyKin(rng: Rng, p: Player, k: KinPick, female = false) {
  const first = k.family.endsWith('Júnior') ? '' : firstName(nameFor(rng, k.nationality, female));
  // a son never takes his father's first name (except a Júnior, whose whole name is his father's)
  p.name = first ? `${first === firstName(k.kin.name) ? firstName(nameFor(rng, k.nationality, female)) : first} ${k.family}` : k.family;
  p.nationality = k.nationality;
  p.potential = Math.min(195, p.potential + k.paBonus);
  p.kin = k.kin;
}

/** For the head of youth's comments and messages. */
export function kinLine(p: Player): string | undefined {
  if (!p.kin) return undefined;
  return p.kin.relation === 'son'
    ? `${pName(p)} is the son of ${p.kin.name}${p.kin.club ? `, who made his name at ${p.kin.club}` : ''}.`
    : `${pName(p)} is the younger brother of ${p.kin.name}${p.kin.club ? ` of ${p.kin.club}` : ''}.`;
}

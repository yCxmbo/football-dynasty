/* Referees. Every competitive match has one: from the competition's country for leagues and cups, and from a
   third country for continental ties. A world file can list referees by country (the real-world database lists
   well-known ones); countries without a list get generated names. Each referee has a strictness: how readily he
   books players and gives penalties, a made-up game value between about 0.88 and 1.12 that averages 1, so card
   and goal rates across a season don't change. Hard tackling and pressing cost a little more with a strict one.
   Everything is worked out from the seed and the fixture, so nothing is stored and results stay repeatable. */
import { compInfo } from './competitions';
import { nameFor } from './namepools';
import { createRng } from './rng';
import type { Fixture, GameState } from './types';
import type { RefereeDef } from './worlddef';

export interface Referee { name: string; country: string; strictness: number }

const hash = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
/** A referee's strictness: from the world file if it says, otherwise a mild value from his name (mean 1). */
export function strictnessFor(r: RefereeDef): number {
  if (typeof r.strictness === 'number') return Math.max(0.7, Math.min(1.3, r.strictness));
  const u = (hash(r.name) % 1000) / 999, v = (hash(r.name + '·') % 1000) / 999;
  return Math.round((1 + (u + v - 1) * 0.12) * 100) / 100; // triangular around 1, from 0.88 to 1.12
}
export const strictLabel = (r: Referee) => (r.strictness >= 1.05 ? 'strict' : r.strictness <= 0.95 ? 'lenient' : 'average');

const NAT: Record<string, string> = { eng: 'ENG', esp: 'ESP', ita: 'ITA', ger: 'GER', fra: 'FRA', por: 'POR', ned: 'NED', bel: 'BEL', tur: 'TUR', sco: 'SCO', bra: 'BRA', arg: 'ARG', usa: 'USA', ksa: 'KSA', mex: 'MEX' };
const pools = new WeakMap<object, Map<string, Referee[]>>();

/** A country's referees: the world's list, or twelve generated ones. */
export function refereesOf(s: GameState, country: string): Referee[] {
  let m = pools.get(s.world);
  if (!m) { m = new Map(); pools.set(s.world, m); }
  let list = m.get(country);
  if (!list) {
    const listed = (s.world.referees ?? []).filter((r) => r.country === country);
    if (listed.length >= 6) list = listed.map((r) => ({ name: r.name, country, strictness: strictnessFor(r) }));
    else {
      const rng = createRng((hash(`${s.seed}:ref:${country}`)) >>> 0);
      const names = new Set(listed.map((r) => r.name));
      while (names.size < 12) names.add(nameFor(rng, NAT[country] ?? country.toUpperCase(), !!s.world.women));
      list = [...names].map((name) => { const def = listed.find((r) => r.name === name); return { name, country, strictness: strictnessFor(def ?? { name, country }) }; });
    }
    m.set(country, list);
  }
  return list;
}

/** The referee for a fixture (none for friendlies). */
export function refereeFor(s: GameState, f: Fixture): Referee | undefined {
  if (f.comp === 'friendly') return undefined;
  const c = compInfo(s, f.comp);
  const home = s.clubs[f.homeId]?.country, away = s.clubs[f.awayId]?.country;
  let list: Referee[];
  if (c.kind === 'continental' || !c.country) {
    // a neutral referee: from another country, preferring countries with a listed panel
    const listed = new Set((s.world.referees ?? []).map((r) => r.country));
    const others = s.world.countries.map((x) => x.id).filter((id) => id !== home && id !== away);
    const pick = others.filter((id) => listed.has(id));
    list = (pick.length ? pick : others.length ? others : [home ?? 'eng']).flatMap((id) => refereesOf(s, id));
  } else list = refereesOf(s, c.country);
  return list.length ? list[hash(`${s.seed}:${f.id}`) % list.length] : undefined;
}

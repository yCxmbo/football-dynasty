/* Your legacy as a manager: one running dynasty score across your whole career, and a timeline of what built it.
   Everything is worked out from what the save already keeps (each club's season records, trophy cabinets, your
   spells at clubs, season reviews, legends, achievements and awards), so a career that started before this
   existed has its score straight away. */
import { ACHIEVEMENTS } from './achievements';
import type { GameState, Trophy } from './types';

export type LegacyKind = 'joined' | 'left' | 'resigned' | 'sacked' | 'trophy' | 'promoted' | 'relegated' | 'finish' | 'award' | 'legend' | 'youth' | 'loyalty';
/** One line on the timeline: its kind and the values it shows (the screen words it, so it can be translated). */
export interface LegacyEvent { season: string; kind: LegacyKind; club?: string; points: number; /** A competition, division, award or player. */ name?: string; n?: number; m?: number }
export interface LegacySeason { season: string; club: string; points: number }
export interface Legacy {
  score: number;
  rank: { title: string; next?: { title: string; at: number } };
  /** Where the points came from. */
  parts: Record<'seasons' | 'finishes' | 'trophies' | 'movement' | 'youth' | 'loyalty' | 'honours', number>;
  seasons: LegacySeason[];
  events: LegacyEvent[];
  counts: { seasons: number; clubs: number; trophies: number; promotions: number; relegations: number; youngsters: number; legends: number; sacked: number };
}

export const RANKS: Array<[number, string]> = [
  [0, 'Newcomer'], [80, 'Journeyman'], [200, 'Respected'], [400, 'Established'], [700, 'Club icon'],
  [1100, 'Dynasty builder'], [1700, 'Great of the game'], [2500, 'Legend of the game'],
];

export function rankOf(score: number): Legacy['rank'] {
  let i = 0;
  while (i + 1 < RANKS.length && score >= RANKS[i + 1][0]) i++;
  const next = RANKS[i + 1];
  return { title: RANKS[i][1], ...(next ? { next: { title: next[1], at: next[0] } } : {}) };
}

const TROPHY_POINTS: Record<Trophy['tier'], number> = { league: 100, continental: 130, cup: 40, super: 10 };
/** Lower divisions are worth less: the top flight counts in full. */
const tierWeight = (tier: number) => (tier <= 1 ? 1 : tier === 2 ? 0.6 : 0.4);
const seasonStart = (label: string) => Number(label.slice(0, 4));

export function legacyOf(s: GameState): Legacy {
  const me = s.managerName;
  const events: LegacyEvent[] = [];
  const perSeason = new Map<string, LegacySeason>();
  const parts: Legacy['parts'] = { seasons: 0, finishes: 0, trophies: 0, movement: 0, youth: 0, loyalty: 0, honours: 0 };
  const add = (part: keyof Legacy['parts'], season: string, club: string, points: number, ev?: Omit<LegacyEvent, 'season' | 'points' | 'club'>) => {
    points = Math.round(points);
    parts[part] += points;
    const row = perSeason.get(season) ?? { season, club, points: 0 };
    row.points += points;
    perSeason.set(season, row);
    if (ev) events.push({ season, club, points, ...ev });
  };
  const tierByName = new Map(s.world.leagues.map((l) => [l.name, l.tier]));
  const counts: Legacy['counts'] = { seasons: 0, clubs: 0, trophies: 0, promotions: 0, relegations: 0, youngsters: 0, legends: 0, sacked: 0 };

  // the seasons you finished, at every club: from each club's season records
  const fieldSize = new Map<string, number>();
  for (const recs of Object.values(s.history)) for (const r of recs) fieldSize.set(`${r.season}|${r.division}`, (fieldSize.get(`${r.season}|${r.division}`) ?? 0) + 1);
  for (const [clubId, recs] of Object.entries(s.history)) {
    for (const r of recs) {
      if (!r.isYou || r.manager !== me) continue;
      const club = s.clubs[clubId]?.name ?? clubId;
      const tier = tierByName.get(r.division) ?? 1;
      counts.seasons++;
      add('seasons', r.season, club, 10);
      // how high you finished, worth more the higher the division
      const field = Math.max(r.pos, 2, fieldSize.get(`${r.season}|${r.division}`) ?? 20);
      add('finishes', r.season, club, ((field - r.pos) / (field - 1)) * 20 * tierWeight(tier),
        r.pos <= 3 && r.champion !== club ? { kind: 'finish', n: r.pos, name: r.division } : undefined);
      if (r.movement === 'promoted') { counts.promotions++; add('movement', r.season, club, 40, { kind: 'promoted', name: r.division }); }
      if (r.movement === 'relegated') { counts.relegations++; add('movement', r.season, club, -30, { kind: 'relegated', name: r.division }); }
    }
  }

  // trophies: your cabinet, each valued by its kind, its division and how small your club was
  const tierOfTrophy = (name: string): Trophy['tier'] => {
    for (const cab of Object.values(s.trophies)) { const t = cab.find((x) => x.name === name); if (t) return t.tier; }
    return 'cup';
  };
  const spells = s.career?.spells ?? [];
  const clubIn = (season: string) => {
    const y = seasonStart(season);
    return spells.find((sp) => sp.from <= y && (sp.to === undefined || sp.to >= y))?.clubId ?? s.userClubId;
  };
  for (const label of s.manager.trophies) {
    const m = label.match(/^(.*) (\d{4}\/\d{2})$/);
    if (!m) continue;
    const [, name, season] = m;
    const kind = tierOfTrophy(name);
    const clubId = clubIn(season);
    const c = s.clubs[clubId];
    const league = s.world.leagues.find((l) => l.name === name);
    const w = kind === 'league' ? tierWeight(league?.tier ?? 1) : 1;
    // an underdog's trophy counts for more: up to half again for a small club, a little less for a giant
    const underdog = Math.max(0.85, Math.min(1.5, 1 + (70 - (c?.reputation ?? 70)) / 60));
    counts.trophies++;
    add('trophies', season, c?.name ?? '', TROPHY_POINTS[kind] * w * underdog, { kind: 'trophy', name });
  }

  // young players you gave games to (from the season reviews: the last ten seasons)
  for (const r of s.reviews ?? []) {
    if (!r.youngsters.length) continue;
    counts.youngsters += r.youngsters.length;
    add('youth', r.season, r.club, r.youngsters.length * 4,
      r.youngsters.length >= 3 ? { kind: 'youth', n: r.youngsters.length } : undefined);
  }

  // honours: manager awards, players who became legends under you, achievements
  for (const a of s.manager.awards ?? []) {
    const m = a.match(/^(.*) (\d{4}\/\d{2})$/);
    if (m) add('honours', m[2], s.clubs[clubIn(m[2])]?.name ?? '', 25, { kind: 'award', name: m[1] });
  }
  for (const l of s.legends ?? []) {
    counts.legends++;
    const season = `${l.retired}/${String((l.retired + 1) % 100).padStart(2, '0')}`;
    add('honours', season, l.club, 15, { kind: 'legend', name: l.name, n: l.apps, m: l.goals });
  }
  for (const [id, season] of Object.entries(s.achievements ?? {})) {
    if (ACHIEVEMENTS.some((a) => a.id === id)) add('honours', season, '', 5);
  }

  // your clubs: joining, leaving, the sack, and the reward for staying a long time
  const cur = spells[spells.length - 1]; // the one you're in (career state is read, never created here)
  const seen = new Set<string>();
  for (const sp of spells) {
    seen.add(sp.clubId);
    const from = `${sp.from}/${String((sp.from + 1) % 100).padStart(2, '0')}`;
    events.push({ season: from, kind: 'joined', club: sp.club, points: 0 });
    const end = sp === cur ? s.year : sp.to ?? s.year;
    const years = Math.max(0, end - sp.from);
    if (years >= 5) {
      const pts = (years - 4) * 8;
      const at = `${end}/${String((end + 1) % 100).padStart(2, '0')}`;
      add('loyalty', at, sp.club, pts, { kind: 'loyalty', n: years });
    }
    if (sp.to !== undefined && sp !== cur) {
      const to = `${sp.to}/${String((sp.to + 1) % 100).padStart(2, '0')}`;
      if (sp.left === 'sacked') { counts.sacked++; add('movement', to, sp.club, -15, { kind: 'sacked' }); }
      else events.push({ season: to, kind: sp.left === 'resigned' ? 'resigned' : 'left', club: sp.club, points: 0 });
    }
  }
  counts.clubs = Math.max(1, seen.size);

  const score = Math.max(0, Object.values(parts).reduce((a, b) => a + b, 0));
  const order: Record<LegacyKind, number> = { joined: 0, trophy: 1, promoted: 2, finish: 3, award: 4, legend: 5, youth: 6, loyalty: 7, relegated: 8, sacked: 9, resigned: 10, left: 10 };
  events.sort((a, b) => seasonStart(b.season) - seasonStart(a.season) || order[a.kind] - order[b.kind]);
  return {
    score, rank: rankOf(score), parts, events, counts,
    seasons: [...perSeason.values()].sort((a, b) => seasonStart(a.season) - seasonStart(b.season)),
  };
}

/* What goes on a shareable season card: the club, where it finished, trophies, the best players and the results
   that mattered. Pure data; the screen draws it. The table excerpt and key results exist only for the season
   being played (or just finished); an archived season shows what its review kept. */
import { compInfo, leagueTableOf } from './competitions';
import { derbyName } from './rivalries';
import type { SeasonReview } from './seasonreview';
import type { Club, GameState } from './types';

export interface SeasonCard {
  club: Pick<Club, 'id' | 'name' | 'short' | 'colours'>;
  season: string; league: string; pos: number; of: number; pts: number; record: string; goals: string; finished: boolean;
  trophies: string[];
  table?: Array<{ pos: number; name: string; pts: number; us: boolean }>;
  scorer?: { name: string; goals: number };
  best?: { name: string; rating: number };
  results: string[];
  manager: string;
}

export function seasonCardData(s: GameState, r: SeasonReview, current: boolean, finished: boolean): SeasonCard {
  const club = (current ? s.clubs[s.userClubId] : Object.values(s.clubs).find((c) => c.name === r.club)) ?? { id: '', name: r.club, short: r.club.slice(0, 3).toUpperCase(), colours: undefined, league: undefined as string | undefined };
  const trophies = (s.manager.trophies ?? []).filter((t) => t.endsWith(` ${r.season}`)).map((t) => t.slice(0, -(r.season.length + 1)));
  let table: SeasonCard['table'];
  const results: string[] = [];
  if (current && club.league) {
    const t = leagueTableOf(s, club.league), i = t.findIndex((x) => x.clubId === club.id);
    const from = Math.max(0, Math.min(i - 3, t.length - 7));
    table = t.slice(from, from + 7).map((x, k) => ({ pos: from + k + 1, name: x.club, pts: x.pts, us: x.clubId === club.id }));
    const mine = s.fixtures.filter((f) => f.result && f.comp !== 'friendly' && (f.homeId === club.id || f.awayId === club.id));
    const line = (f: (typeof mine)[number]) => {
      const home = f.homeId === club.id, [h, a] = f.result!.score, us = home ? h : a, them = home ? a : h;
      const opp = s.clubs[home ? f.awayId : f.homeId]?.name ?? '';
      const pens = f.result!.pens ? ` (${home ? f.result!.pens[0] : f.result!.pens[1]}-${home ? f.result!.pens[1] : f.result!.pens[0]} pens)` : '';
      return `${us > them || f.result!.winnerId === club.id ? 'W' : us < them || (f.result!.winnerId && f.result!.winnerId !== club.id) ? 'L' : 'D'} ${us}-${them}${pens} ${home ? 'v' : 'at'} ${opp} · ${compInfo(s, f.comp).short ?? compInfo(s, f.comp).name}${f.round === 'Final' ? ' final' : ''}`;
    };
    const finals = mine.filter((f) => f.round === 'Final');
    const margin = (f: (typeof mine)[number]) => { const [h, a] = f.result!.score; return f.homeId === club.id ? h - a : a - h; };
    const biggest = [...mine].sort((a, b) => margin(b) - margin(a) || b.matchday - a.matchday)[0];
    const derby = mine.filter((f) => derbyName(s, f.homeId, f.awayId)).sort((a, b) => margin(b) - margin(a))[0];
    for (const f of [...finals, biggest, derby]) if (f && results.length < 3 && !results.includes(line(f))) results.push(line(f));
  }
  return {
    club: { id: club.id, name: club.name, short: club.short, colours: club.colours },
    season: r.season, league: r.league, pos: r.pos, of: r.of, pts: r.pts, record: `${r.w}W ${r.d}D ${r.l}L`, goals: `${r.gf}-${r.ga}`, finished: !current || finished,
    trophies, table,
    scorer: r.scorers[0] ? { name: r.scorers[0].name, goals: r.scorers[0].goals } : undefined,
    best: r.best[0] ? { name: r.best[0].name, rating: r.best[0].rating } : undefined,
    results, manager: s.managerName,
  };
}

/* Work permits for English clubs (real world only): since 2021 a player from outside the UK and Ireland needs a
   Governing Body Endorsement, won on points. This is a simplified version of the real points table:
     international   share of his country's games in recent seasons, more for a stronger nation (up to 15;
                     a regular for a top-20 nation passes automatically)
     club minutes    share of his club's games this season (or last), weighted by his league's strength (up to 10)
     league          the strength of the league he's leaving (10 for the big five down to 2)
     continental     his club in continental football this season (up to 3)
   15 points pass. Below that a club may use one of its Elite Significance Category (ESC) places a season:
   four for a Premier League club, two in the EFL. Computer-run English clubs keep to the same rules. */
import { NATIONS } from './nations';
import { pName } from './namesakes';
import type { GameState, Player } from './types';

export const PASS_MARK = 15;
const EXEMPT = new Set(['ENG', 'WAL', 'SCO', 'NIR', 'IRL']);
const LEAGUE_BAND: Record<string, number> = {
  eng1: 1, esp1: 1, ita1: 1, ger1: 1, fra1: 1,
  por1: 2, ned1: 2, bel1: 2, bra1: 2, eng2: 2,
  tur1: 3, arg1: 3, mex1: 3, usa1: 3, sco1: 3, ksa1: 3, esp2: 3, ita2: 3, ger2: 3, fra2: 3,
  por2: 4, ned2: 4, bel2: 4, bra2: 4, tur2: 4, eng3: 4, sco2: 5, arg2: 5, ksa2: 5,
};
const LEAGUE_POINTS = [10, 8, 6, 4, 2];
const INTL_POINTS = [15, 12, 9, 6, 3];

/** ESC places a season, by the club's division. */
export const escPlaces = (s: GameState, clubId: string) => (s.clubs[clubId]?.division === 1 ? 4 : 2);
export const escUsed = (s: GameState, clubId: string) => (s.escUsed?.[clubId]?.year === s.year ? s.escUsed[clubId].n : 0);

/** Does signing him for this club need a work permit? */
export function needsPermit(s: GameState, p: Player, clubId: string): boolean {
  return s.world.source === 'real' && s.clubs[clubId]?.country === 'eng' && !EXEMPT.has(p.nationality) && p.clubId !== clubId
    && !(p.loan && p.loan.from === clubId); // his own club's loanee coming back
}

let bandCache: Map<string, number> | undefined;
/** Nations ranked by strength: 1 (top ten) to 5. */
function nationBand(code: string) {
  if (!bandCache) {
    bandCache = new Map();
    [...NATIONS].sort((a, b) => b.ovr - a.ovr).forEach((n, i) => bandCache!.set(n.code, i < 10 ? 1 : i < 20 ? 2 : i < 30 ? 3 : i < 50 ? 4 : 5));
  }
  return bandCache.get(code) ?? 5;
}

export interface PermitPoints { total: number; intl: number; club: number; league: number; continental: number; auto: boolean }
export function permitPoints(s: GameState, p: Player): PermitPoints {
  const seller = s.clubs[p.clubId];
  // international: caps per season since 19, against about nine games a season
  const band = nationBand(p.nationality);
  const share = Math.min(1, (p.intl?.caps ?? 0) / (Math.max(1, p.age - 19) * 9));
  const auto = band <= 2 && share >= 0.6;
  const intl = Math.round(share * INTL_POINTS[band - 1]);
  const lb = (seller?.league && LEAGUE_BAND[seller.league]) || 5;
  const league = LEAGUE_POINTS[lb - 1];
  // club minutes: this season's share of games, or last season's if this one has barely started
  const weeks = Math.max(1, Math.min(s.matchday, s.leagueWeeks));
  const now = s.matchday > 8 ? p.current.apps / weeks : 0;
  const last = (p.career[0]?.apps ?? 0) / 38;
  const club = Math.round(Math.min(1, Math.max(now, last)) * 10 * [1, 0.85, 0.7, 0.55, 0.4][lb - 1]);
  const comps = Object.values(s.comps).filter((c) => c.kind === 'continental');
  const inCont = comps.filter((c) => s.fixtures.some((f) => f.comp === c.id && (f.homeId === p.clubId || f.awayId === p.clubId)));
  const continental = inCont.some((c) => c.rank === 1) ? 3 : inCont.length ? 2 : 0;
  const total = auto ? Math.max(PASS_MARK, intl + club + league + continental) : intl + club + league + continental;
  return { total, intl, club, league, continental, auto };
}

export interface PermitVerdict { needed: boolean; ok: boolean; esc?: boolean; points?: PermitPoints; reason?: string }
/** Can this club get him a work permit? `esc`: only through one of its ESC places. */
export function permitVerdict(s: GameState, p: Player, clubId: string): PermitVerdict {
  if (!needsPermit(s, p, clubId)) return { needed: false, ok: true };
  const points = permitPoints(s, p);
  if (points.total >= PASS_MARK) return { needed: true, ok: true, points };
  if (escUsed(s, clubId) < escPlaces(s, clubId)) return { needed: true, ok: true, esc: true, points };
  return { needed: true, ok: false, points, reason: `${pName(p)} wouldn't get a work permit: ${points.total} points of the ${PASS_MARK} needed, and ${s.clubs[clubId].name} have used all ${escPlaces(s, clubId)} ESC places this season.` };
}

/** Called when a signing goes through: uses an ESC place if the permit needed one. */
export function notePermit(s: GameState, p: Player, clubId: string) {
  const v = permitVerdict(s, p, clubId);
  if (!v.esc) return;
  const e = (s.escUsed ??= {});
  e[clubId] = { year: s.year, n: escUsed(s, clubId) + 1 };
}

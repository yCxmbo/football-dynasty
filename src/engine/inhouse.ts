/* In-house games: a midweek match between your first eleven and the next best players in the squad (reserves and
   under-21s). Arranged from the Training screen, at most one a week and not the day before (or on) a match day.
   Nothing counts for stats or records. The starters get a little sharper for the next match, fringe players who
   play well are lifted, and anyone can pick up a knock at training rates; everyone who plays is a bit more tired. */
import { daysToNextMatch, today, userLineup } from './game';
import { squadOf } from './index';
import { createLive, runToEnd, toResult } from './live';
import { available, pickLineup } from './match';
import { recordInjury } from './medical';
import { formatDate } from './fixtures';
import { createRng } from './rng';
import type { GameState } from './types';

export interface InHouseGame { date: string; score: [number, number]; impressed: string[]; injured: string[] }

/** Why an in-house game can't be played today, or undefined. */
export function cantPlayInHouse(s: GameState): string | undefined {
  if (s.career?.sacked) return 'You have no club.';
  const days = daysToNextMatch(s);
  if (days !== undefined && days <= 1) return 'Not on a match day or the day before one.';
  const last = s.inHouse?.date;
  if (last && (Date.parse(today(s)) - Date.parse(last)) / 86_400_000 < 7) return 'One a week at most.';
  const fit = squadOf(s, s.userClubId).filter((p) => available(p) && !p.loan);
  if (fit.length < 22) return 'Not enough fit players for two sides.';
  return undefined;
}

/** Plays an in-house game today. Returns a message on failure, or null. */
export function playInHouse(s: GameState): string | null {
  const why = cantPlayInHouse(s);
  if (why) return why;
  const squad = squadOf(s, s.userClubId).filter((p) => available(p) && !p.loan);
  const firstIds = new Set(userLineup(s).filter((id) => squad.some((p) => p.id === id)));
  const first = squad.filter((p) => firstIds.has(p.id));
  const rest = squad.filter((p) => !firstIds.has(p.id));
  // the reserves are whoever isn't in the eleven, academy players included (pickLineup only looks at first-teamers)
  const reservesIds = pickLineup(rest.map((p) => (p.squad === 'First team' ? p : { ...p, squad: 'First team' as const })), '4-3-3');
  const reserves = reservesIds.map((id) => s.players[id]).filter(Boolean);
  if (first.length < 11 || reserves.length < 11) return 'Not enough fit players for two sides.';
  const seed = (s.seed ^ Date.parse(today(s)) / 86_400_000) >>> 0;
  const lm = createLive(seed, { xi: first, bench: [], formation: s.formation, name: 'First team' }, { xi: reserves, bench: [], formation: '4-3-3', name: 'Reserves' }, 'Training ground');
  runToEnd(lm);
  const { result, conditions } = toResult(lm, 'first', 'reserves');
  const rng = createRng(seed ^ 0x1e5);
  const impressed: string[] = [], injured: string[] = [];
  for (const [list, starters] of [[result.ratings.home, true], [result.ratings.away, false]] as const) {
    for (const r of list) {
      const p = s.players[r.playerId];
      if (!p) continue;
      // a training game: half the usual tiredness
      const c = conditions[p.id];
      if (c !== undefined) p.condition = Math.round(((p.condition ?? 100) + c) / 2);
      if (r.injured) { p.injuredFor = 1 + rng.int(0, 1); recordInjury(s, p, 'training'); injured.push(p.id); continue; }
      if (!starters && r.rating >= 7.2) { p.morale = 'high'; impressed.push(p.id); }
    }
  }
  s.inHouse = { date: today(s), score: result.score, impressed, injured };
  const name = (id: string) => s.players[id]?.name ?? '';
  s.inbox.unshift({ id: `m${s.nextId++}`, date: formatDate(today(s)), unread: true, category: 'training', from: 'Head coach', role: 'Training ground',
    subject: `In-house game: first team ${result.score[0]}–${result.score[1]} reserves`,
    body: [
      'The first eleven are sharper for the next match.',
      impressed.length ? `Impressed: ${impressed.map(name).join(', ')}.` : 'Nobody from the reserves pushed for a place.',
      ...(injured.length ? [`Knocks: ${injured.map(name).join(', ')}.`] : []),
    ] });
  return null;
}

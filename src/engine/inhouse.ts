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

/** Build two distinct, slot-ordered elevens, including eligible reserve and youth players.
 * pickLineup normally filters to first-team players; use temporary selection copies
 * rather than changing anyone's actual squad assignment.
 */
function inHouseLineups(s: GameState) {
  const squad = squadOf(s, s.userClubId).filter((p) => available(p) && !p.loan);
  if (squad.length < 22) return undefined;
  const eligible = new Set(squad.map((p) => p.id));
  const selected = userLineup(s);
  const firstIds = selected.length === 11 && new Set(selected).size === 11 && selected.every((id) => eligible.has(id))
    ? selected
    : pickLineup(squad.map((p) => ({ ...p, squad: 'First team' as const })), s.formation);
  const used = new Set(firstIds);
  const rest = squad.filter((p) => !used.has(p.id));
  const reservesIds = pickLineup(rest.map((p) => ({ ...p, squad: 'First team' as const })), '4-3-3');
  if (firstIds.length !== 11 || reservesIds.length !== 11 || !firstIds.every((id) => eligible.has(id)) || !reservesIds.every((id) => eligible.has(id) && !used.has(id))) return undefined;
  return { first: firstIds.map((id) => s.players[id]), reserves: reservesIds.map((id) => s.players[id]) };
}

/** Why an in-house game can't be played today, or undefined. */
export function cantPlayInHouse(s: GameState): string | undefined {
  if (s.career?.sacked) return 'You have no club.';
  const days = daysToNextMatch(s);
  if (days !== undefined && days <= 1) return 'Not on a match day or the day before one.';
  const last = s.inHouse?.date;
  if (last && (Date.parse(today(s)) - Date.parse(last)) / 86_400_000 < 7) return 'One a week at most.';
  if (!inHouseLineups(s)) return 'Not enough fit players for two sides.';
  return undefined;
}

/** Plays an in-house game today. Returns a message on failure, or null. */
export function playInHouse(s: GameState): string | null {
  const why = cantPlayInHouse(s);
  if (why) return why;
  const lineups = inHouseLineups(s);
  if (!lineups) return 'Not enough fit players for two sides.';
  const { first, reserves } = lineups;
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

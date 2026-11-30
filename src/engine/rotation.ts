/* Rotation advice before your next match. For each starter it weighs his fitness, how many matches he has played
   in the last eight days, and what's coming: if a bigger match follows within three days, or he is on his third
   game in a week, or he is simply worn out, it suggests resting him for the best fresh player for his slot (no more than
   about 12% weaker there). Each suggestion says why; nothing changes until you apply it,
   and you can tell it to keep a player for this match. */
import { compInfo } from './competitions';
import { playedOn } from './tv';
import { derbyName } from './rivalries';
import { fitFor, slotsOf, available } from './match';
import { squadOf } from './index';
import { POS_GROUP } from './ratings';
import type { Fixture, GameState, Player } from './types';

export interface RestAdvice { slot: number; offId: string; onId: string; reason: string }

const DAY = 86_400_000;
const dateOf = (s: GameState, f: Fixture) => (f.tv?.shift ? playedOn(f) : s.calendar[f.matchday - 1]?.date ?? ''); // a TV pick may move it to Sunday or Monday
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
const userFixtures = (s: GameState) => s.fixtures.filter((f) => f.homeId === s.userClubId || f.awayId === s.userClubId);
const opponent = (s: GameState, f: Fixture) => s.clubs[f.homeId === s.userClubId ? f.awayId : f.homeId];

/** How much a match matters (league 1, derbies, strong opponents, cup ties late on and continental nights count more). */
export function importance(s: GameState, f: Fixture) {
  const c = compInfo(s, f.comp), us = s.clubs[s.userClubId], them = opponent(s, f);
  if (f.comp === 'friendly') return 0;
  let v = 1;
  if (derbyName(s, f.homeId, f.awayId)) v += 1;
  if (them && them.reputation >= us.reputation - 3) v += 0.5;
  if (c.kind === 'continental') v += 0.75;
  if (c.kind !== 'league' && /Final|Semi/.test(f.round)) v += 1;
  if (c.kind === 'cup' && them && them.reputation < us.reputation - 15 && !/Final|Semi/.test(f.round)) v -= 0.5;
  return v;
}

/** Matches a player has played for you since a date (his appearances in your results). */
function playedSince(s: GameState, p: Player, since: string) {
  return userFixtures(s).filter((f) => f.result && dateOf(s, f) >= since && [...f.result.ratings.home, ...f.result.ratings.away].some((r) => r.playerId === p.id && r.minutes > 0)).length;
}

/** Suggestions for your next match, given the line-up as it stands. */
export function rotationAdvice(s: GameState, lineup: string[] = s.lineup): RestAdvice[] {
  const next = userFixtures(s).filter((f) => !f.result && f.matchday >= s.matchday).sort((a, b) => a.matchday - b.matchday);
  const f = next[0];
  if (!f || f.comp === 'friendly') return [];
  const d0 = dateOf(s, f);
  const soon = next.slice(1, 4).filter((x) => days(d0, dateOf(s, x)) <= 3 && importance(s, x) > importance(s, f) + 0.4)[0];
  const keep = new Set(s.rotationKeep?.fixtureId === f.id ? s.rotationKeep.ids : []);
  const slots = slotsOf(s.formation);
  const used = new Set(lineup);
  const squad = squadOf(s, s.userClubId).filter((p) => p.squad === 'First team' && !p.loan && available(p));
  const weekAgo = new Date(Date.parse(d0 + 'T12:00:00Z') - 8 * DAY).toISOString().slice(0, 10);
  const out: RestAdvice[] = [];
  lineup.forEach((id, i) => {
    const p = s.players[id];
    if (!p || keep.has(id) || POS_GROUP[p.pos] === 'GK') return;
    const cond = p.condition ?? 100, games = playedSince(s, p, weekAgo);
    const reason = cond < 72 ? `Worn out (${Math.round(cond)}% fit).`
      : soon && cond < 88 ? `${opponent(s, soon)?.name} are next, ${days(d0, dateOf(s, soon))} days later: the bigger game.`
      : games >= 2 && cond < 92 ? `This would be his third game in eight days.`
      : undefined;
    if (!reason) return;
    // the best fresh player who can play the slot, not much weaker there (within about 12%)
    const level = (x: Player) => x.ability * fitFor(x, slots[i]);
    const rep = squad.filter((x) => !used.has(x.id) && (x.condition ?? 100) >= 85 && POS_GROUP[x.pos] !== 'GK' && fitFor(x, slots[i]) >= 0.85 && level(x) >= level(p) * 0.88)
      .sort((a, b) => level(b) - level(a))[0];
    if (!rep) return;
    used.add(rep.id);
    out.push({ slot: i, offId: p.id, onId: rep.id, reason });
  });
  return out;
}

/** Applies suggestions to your line-up. */
export function applyRotation(s: GameState, advice: RestAdvice[]) {
  const lineup = [...s.lineup];
  for (const a of advice) if (lineup[a.slot] === a.offId && !lineup.includes(a.onId)) lineup[a.slot] = a.onId;
  s.lineup = lineup;
}

/** Keeps a player in for the next match (no more advice to rest him). */
export function keepForNext(s: GameState, playerId: string) {
  const f = userFixtures(s).filter((x) => !x.result && x.matchday >= s.matchday).sort((a, b) => a.matchday - b.matchday)[0];
  if (!f) return;
  const k = s.rotationKeep?.fixtureId === f.id ? s.rotationKeep : { fixtureId: f.id, ids: [] };
  if (!k.ids.includes(playerId)) k.ids.push(playerId);
  s.rotationKeep = k;
}

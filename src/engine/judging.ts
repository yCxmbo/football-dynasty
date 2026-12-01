/* What your staff think a player is worth on the pitch, and how that becomes stars.

   As in Football Manager, the game never shows Current or Potential Ability (CA, PA) as numbers. Stars are your
   staff's judgement, made against your own squad:
   - five stars is a player as good as your best (the average of your top three first-teamers), so the same player
     has fewer stars after a move to a stronger club or a promotion, and more after a step down;
   - your own players' current ability is known; their potential is your coaches' estimate (the youth coach's for the
     academy), and a weak coach can misjudge it;
   - other clubs' players are your scouts' estimate: the less you know about a player, the wider the range and the
     further off it can be, and even a fully scouted player is judged only as well as your chief scout can judge.
   Misjudgements stay the same for the same staff member, so stars don't flicker; a new coach or scout sees players
   afresh. */

import { squadOf } from './index';
import { staffRating } from './staff';
import { knowledgeOf } from './transfers';
import type { GameState, Player } from './types';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const hash = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
/** A fixed number from -1 to 1 for this key. */
const noise = (key: string) => (hash(key) % 2001) / 1000 - 1;

/** The CA range for ½ to 5 stars: five stars is your best players' level, ½ star is 95 below it. */
export function starScale(s: GameState) {
  const ft = squadOf(s, s.userClubId).filter((p) => p.squad === 'First team' && !(p.loan && p.loan.from !== s.userClubId)).map((p) => p.ability).sort((a, b) => b - a);
  const top = ft.length ? ft.slice(0, 3).reduce((a, b) => a + b, 0) / Math.min(3, ft.length) : 120;
  return { low: Math.max(1, Math.round(top - 95)), high: Math.round(top) };
}

const isOurs = (s: GameState, p: Player) => p.clubId === s.userClubId || p.loan?.from === s.userClubId;

export interface Judgement { /** Estimated current ability. */ ca: number; /** Estimated potential ability. */ pa: number; /** How sure (0–100): widens the star ranges. */ knowledge: number }

/** Your staff's estimate of a player's current and potential ability. */
export function judge(s: GameState, p: Player): Judgement {
  if (isOurs(s, p)) {
    const role = p.squad === 'First team' ? 'coach' : 'youth';
    const who = s.staff?.[role]?.id ?? role;
    const err = (20 - staffRating(s, role)) * 0.9; // a 20 rated coach is spot on, a 10 within about ±9
    const pa = clamp(Math.round(p.potential + noise(`${p.id}:pa:${who}`) * err), p.ability, 200);
    return { ca: p.ability, pa, knowledge: 100 };
  }
  const k = knowledgeOf(s, p);
  const who = s.staff?.scout?.id ?? 'scout';
  const err = ((100 - k) / 100) * 14 + (20 - staffRating(s, 'scout')) * 0.5;
  const ca = clamp(Math.round(p.ability + noise(`${p.id}:ca:${who}`) * err * 0.6), 1, 200);
  const pa = clamp(Math.round(p.potential + noise(`${p.id}:pa:${who}`) * err), ca, 200);
  return { ca, pa, knowledge: k };
}

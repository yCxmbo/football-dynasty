/* The assistant in the dugout: during a live match he suggests one change at a time, looked at again every five
   minutes. Each suggestion can be taken with one tap (or the A key) or dismissed:
     a booked defender up against their best attacker late on → take him off before he sees red
     a tired outfield player → bring on the best fresh player for that position
     chasing the game late → go more attacking; a narrow lead late → drop deeper
     their attacker having a fine game → man-mark him
   A better assistant (staff rating) spots things sooner and picks better; a weak one is slower and sometimes picks
   the second-best substitute. He only reads the match: simmed matches never ask him, so results don't change. */
import { setOppInstr, substitute, conditionFactor, MAX_SUBS, ratingOf, type LiveMatch } from './live';
import { POS_GROUP } from './ratings';
import { createRng } from './rng';
import type { Instructions } from './instructions';

type SideKey = 'home' | 'away';
export interface Advice { id: string; kind: 'card' | 'tired' | 'attack' | 'defend' | 'mark'; text: string; reason: string; offId?: string; onId?: string; markId?: string; mentality?: Instructions['mentality'] }

const onPitch = (lm: LiveMatch, key: SideKey) => lm[key].xi.filter((x): x is string => !!x && !lm.perf[x]?.offAt);
const surname = (n: string) => n.split(' ').slice(-1)[0];

/** The best bench player for a position group (a weak assistant sometimes names the second best). */
function replacement(lm: LiveMatch, key: SideKey, offId: string, weak: boolean, pick: number) {
  const group = POS_GROUP[lm.players[offId].pos];
  const bench = lm[key].bench.filter((id) => !lm.perf[id]).map((id) => lm.players[id])
    .sort((a, b) => (POS_GROUP[b.pos] === group ? 1 : 0) - (POS_GROUP[a.pos] === group ? 1 : 0) || b.ability * conditionFactor(b.condition) - a.ability * conditionFactor(a.condition));
  const same = bench.filter((p) => POS_GROUP[p.pos] === group);
  const list = same.length ? same : bench.filter((p) => POS_GROUP[p.pos] !== 'GK');
  if (!list.length) return undefined;
  return weak && list.length > 1 && pick < 0.5 ? list[1] : list[0];
}

/** What the assistant suggests now (or nothing). `quality` is his staff rating (1–20). `skip` holds dismissed ids. */
export function advise(lm: LiveMatch, key: SideKey, quality: number, skip: Set<string> = new Set()): Advice | undefined {
  if (lm.done || lm.minute < 5) return undefined;
  const m = lm.minute, us = lm[key], themKey: SideKey = key === 'home' ? 'away' : 'home', them = lm[themKey];
  const si = key === 'home' ? 0 : 1, diff = lm.score[si] - lm.score[1 - si];
  const slow = (20 - Math.max(1, Math.min(20, quality))) / 20; // 0 for the best assistant, ~1 for the worst
  const rng = createRng((m * 7919 + quality * 31 + (key === 'home' ? 1 : 2)) >>> 0);
  const weak = rng.next() < slow * 0.8;
  const subsLeft = us.subsUsed < MAX_SUBS;
  const ok = (a: Advice) => (skip.has(a.id) ? undefined : a);
  const mine = onPitch(lm, key).map((id) => lm.players[id]);
  const mentality = us.instr?.mentality ?? 'balanced';

  // 1. a booked defender facing their best attacker, late on
  if (subsLeft && m >= 55 + slow * 15 && m <= 85) {
    const threat = onPitch(lm, themKey).map((id) => lm.players[id]).filter((p) => ['ST', 'W', 'AM'].includes(POS_GROUP[p.pos])).sort((a, b) => b.ability - a.ability)[0];
    const booked = mine.find((p) => ['CB', 'FB'].includes(POS_GROUP[p.pos]) && lm.perf[p.id]?.card === 'yellow');
    if (threat && booked) {
      const on = replacement(lm, key, booked.id, weak, rng.next());
      const a = on && ok({ id: `card:${booked.id}`, kind: 'card', offId: booked.id, onId: on.id, text: `Take ${surname(booked.name)} off for ${surname(on.name)}`, reason: `He's on a yellow card and ${surname(threat.name)} is running at him.` });
      if (a) return a;
    }
  }
  // 2. a tired outfield player
  if (subsLeft && m >= 50) {
    const limit = 72 - slow * 8; // about 68% for an average assistant, 64% for a poor one
    const tired = mine.filter((p) => POS_GROUP[p.pos] !== 'GK' && p.condition < limit).sort((a, b) => a.condition - b.condition)[0];
    if (tired) {
      const on = replacement(lm, key, tired.id, weak, rng.next());
      const a = on && ok({ id: `tired:${tired.id}`, kind: 'tired', offId: tired.id, onId: on.id, text: `Bring on ${surname(on.name)} for ${surname(tired.name)}`, reason: `${surname(tired.name)} is tiring (${Math.round(tired.condition)}% fit).` });
      if (a) return a;
    }
  }
  // 3. chasing the game, or protecting a narrow lead
  if (diff < 0 && m >= 65 + slow * 10 && !['positive', 'attacking', 'very attacking'].includes(mentality)) {
    const a = ok({ id: `attack:${m >= 80 ? 'late' : 'mid'}`, kind: 'attack', mentality: m >= 80 ? 'very attacking' : 'attacking', text: m >= 80 ? 'Go all out for a goal' : 'Go more attacking', reason: `We're ${-diff} down with ${90 - m} minutes left.` });
    if (a) return a;
  }
  if (diff === 1 && m >= 78 + slow * 6 && !['defensive', 'very defensive', 'cautious'].includes(mentality)) {
    const a = ok({ id: 'defend', kind: 'defend', mentality: 'defensive', text: 'Drop deeper and protect the lead', reason: `One goal up with ${90 - m} minutes left.` });
    if (a) return a;
  }
  // 4. their best player is running the game: man-mark him
  if (m >= 20 + slow * 15 && m <= 75 && Object.keys(them.instrOn ?? {}).length < 2) {
    const star = onPitch(lm, themKey).filter((id) => !them.instrOn?.[id] && ['ST', 'W', 'AM'].includes(POS_GROUP[lm.players[id].pos]))
      .map((id) => ({ id, r: ratingOf(lm, id, themKey) })).sort((a, b) => b.r - a.r)[0];
    if (star && star.r >= 7.4) {
      const p = lm.players[star.id];
      const a = ok({ id: `mark:${star.id}`, kind: 'mark', markId: star.id, text: `Man-mark ${surname(p.name)}`, reason: `He's their best player today (${star.r.toFixed(1)}).` });
      if (a) return a;
    }
  }
  return undefined;
}

/** Puts a suggestion into effect. Returns an error, or null. */
export function takeAdvice(lm: LiveMatch, key: SideKey, a: Advice): string | null {
  if (a.offId && a.onId) return substitute(lm, key, a.offId, a.onId);
  if (a.mentality) { const s = lm[key]; s.instr = { ...(s.instr ?? ({} as Instructions)), mentality: a.mentality }; return null; }
  if (a.markId) return setOppInstr(lm, key, a.markId, 'tight');
  return null;
}

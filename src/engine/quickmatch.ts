/* The quick model: matches between computer-run clubs in the leagues and cups of other countries (unless you follow
   every league, in Settings). No minute-by-minute play: goals come from the two elevens' strength (ability, fit for
   their positions, fitness, the manager), the home edge and the weather; scorers, assists, cards, injuries,
   substitutions, fatigue and ratings at the full engine's rates. Its numbers are fitted to the full engine's
   (goals, results, cards, shots, injuries); see quickmatch.test.ts. */
import { conditionFactor } from './live';
import { fitFor, slotsOf, type Formation } from './match';
import { POS_GROUP } from './ratings';
import type { Rng } from './rng';
import type { MatchEvent, MatchResult, Player, PlayerRating } from './types';
import type { WeatherEffect } from './weather';

/** Tuning, fitted to the full engine. */
export const QUICK = { home: 1.44, away: 1.33, power: 2.3, shared: 0.08, yellow: 1.7, red: 0.065, injury: 0.08, shots: 7 };
const SCORER: Record<string, number> = { GK: 0, CB: 0.6, FB: 0.5, DM: 0.6, CM: 1.2, AM: 2.2, W: 2.6, ST: 4.2 };

export interface QuickSide { id: string; xi: Player[]; bench: Player[]; formation: Formation; boost: number }
const poisson = (rng: Rng, lambda: number) => { const l = Math.exp(-lambda); let k = 0, p = 1; do { k++; p *= rng.next(); } while (p > l && k < 15); return k - 1; };
const surname = (n: string) => { const i = n.indexOf(' '); return i < 0 ? n : n.slice(i + 1); };
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** A side's strength: its eleven's ability, fit for their slots and fitness, and the manager's edge. */
function strength(s: QuickSide) {
  const slots = slotsOf(s.formation);
  let sum = 0, n = 0;
  s.xi.forEach((p, i) => { sum += p.ability * fitFor(p, slots[i] ?? p.pos) * conditionFactor(p.condition ?? 100); n++; });
  return (n ? sum / n : 60) * Math.min(1, 0.6 + n * 0.0364) * s.boost;
}

/** Defensive rating adjustment using only goals conceded during the player's stint.
 * Quick matches have no individual shot/save events, so do not invent save counts.
 */
export function defensiveRatingBonus(pos: string, minutes: number, conceded: number) {
  const group = POS_GROUP[pos];
  const share = clamp(minutes / 90, 0, 1);
  const weight = group === 'GK' ? 1 : group === 'CB' || group === 'FB' ? 0.8 : group === 'DM' ? 0.4 : 0;
  if (!weight) return 0;
  // Partial clean sheets earn a proportional bonus; conceding repeatedly lowers the rating.
  return weight * (conceded === 0 ? 0.4 * share : -Math.min(0.3, 0.06 * conceded));
}

/** Injury hazard per unit of playing time, matching the detailed engine's fatigue response. */
export function quickInjuryWeight(condition: number, proneness: number) {
  return (condition < 70 ? 1.8 : 1) * (0.6 + proneness / 25);
}

/** Rotation can be worthwhile even if the fresh player is slightly weaker.
 * The later the window, the smaller the cost of resting an established starter.
 */
export function quickRotationEligible(at: number, fitness: number, current: number, fresh: number, freshFitness: number) {
  const threshold = at <= 60 ? 83 : at <= 70 ? 81 : 79;
  if (fitness > threshold || freshFitness < fitness + 5) return false;
  const floor = fitness < 55 ? 0.70 : at <= 60 ? 0.88 : at <= 70 ? 0.83 : 0.78;
  return fresh >= current * floor;
}

/** Eligible changes are optional unless the starter is severely fatigued.
 * Sample each available tactical change independently to model manager discretion.
 */
export function quickRotationPropensity(fitness: number) {
  if (fitness < 55) return 1;
  return clamp(0.20 + (75 - fitness) * 0.003, 0.15, 0.26);
}

export function quickResult(rng: Rng, home: QuickSide, away: QuickSide, o: { neutral?: boolean; knockout?: boolean; derby?: boolean; weather: WeatherEffect; /** The referee's strictness (1 = average). */ strict?: number }): { result: MatchResult; conditions: Record<string, number> } {
  const th = strength(home), ta = strength(away), ratio = th / Math.max(1, ta);
  const lam = [(o.neutral ? (QUICK.home + QUICK.away) / 2 : QUICK.home) * Math.pow(ratio, QUICK.power) * o.weather.xg, (o.neutral ? (QUICK.home + QUICK.away) / 2 : QUICK.away) * Math.pow(1 / ratio, QUICK.power) * o.weather.xg].map((x) => clamp(x, 0.15, 5));
  const shared = poisson(rng, QUICK.shared);
  const sides = [home, away];
  const score: [number, number] = [0, 0];
  const stats = { shots: [0, 0] as [number, number], onTarget: [0, 0] as [number, number], xg: [0, 0] as [number, number], corners: [0, 0] as [number, number], fouls: [0, 0] as [number, number], yellow: [0, 0] as [number, number], red: [0, 0] as [number, number] };
  const perf: Record<string, PlayerRating> = {};
  const conditions: Record<string, number> = {};
  const goals: Array<{ minute: number; si: number; id: string; name: string }> = [];
  const events: MatchEvent[] = [];
  sides.forEach((s, si) => {
    for (const p of s.xi) perf[p.id] = { playerId: p.id, rating: 6.3 + rng.normal(0, 0.3), goals: 0, assists: 0, minutes: 90 };
    // goals: who scores and who sets them up
    const n = shared + poisson(rng, Math.max(0.05, lam[si] - QUICK.shared));
    score[si] = n;
    const goalMinutes = Array.from({ length: n }, () => rng.int(1, 90));
    const shots = n + poisson(rng, QUICK.shots * clamp(lam[si] / 1.4, 0.4, 2));
    stats.shots[si] = shots; stats.onTarget[si] = n + Math.round((shots - n) * 0.38); stats.xg[si] = Math.round(lam[si] * 100) / 100;
    stats.corners[si] = poisson(rng, 5 * clamp(lam[si] / 1.3, 0.6, 1.6)); stats.fouls[si] = poisson(rng, (o.derby ? 15 : 11) * o.weather.fouls);
    // cards
    const yellows = poisson(rng, QUICK.yellow * (o.derby ? 1.4 : 1) * o.weather.fouls * (o.strict ?? 1));
    for (let y = 0; y < yellows; y++) { const p = rng.pick(s.xi); if (!perf[p.id].card) { perf[p.id].card = 'yellow'; stats.yellow[si]++; } }
    if (rng.chance(QUICK.red * (o.derby ? 1.4 : 1) * (o.strict ?? 1))) {
      const p = rng.pick(s.xi.filter((x) => POS_GROUP[x.pos] !== 'GK'));
      if (p) { if (perf[p.id].card === 'yellow') stats.yellow[si]--; perf[p.id].card = 'red'; stats.red[si]++; const m = rng.int(30, 89); perf[p.id].subbedOff = m; perf[p.id].minutes = m; events.push({ minute: m, order: 0, type: 'red', side: si ? 'away' : 'home', playerId: p.id, player: surname(p.name), text: '' }); }
    }
    // fitness: everyone tires over 90 minutes
    const drop = (p: Player, mins: number) => (0.26 + (20 - (p.attributes.Stamina ?? 10)) * 0.012) * mins * o.weather.fatigue;
    for (const p of s.xi) conditions[p.id] = Math.max(20, Math.round((p.condition ?? 100) - drop(p, perf[p.id].minutes)));
    const bench = [...s.bench];
    const slots = slotsOf(s.formation);
    const occupiedSlots = new Map(s.xi.map((p, i) => [p.id, slots[i] ?? p.pos]));
    const replacementFor = (off: Player) => {
      const slot = occupiedSlots.get(off.id) ?? off.pos;
      const candidates = bench.filter((b) => POS_GROUP[b.pos] === 'GK' ? slot === 'GK' : slot !== 'GK');
      const value = (p: Player) => p.ability * fitFor(p, slot) * conditionFactor(p.condition ?? 100);
      return candidates.sort((a, b) => value(b) - value(a))[0];
    };
    const bringOn = (off: Player, at: number, injured = false) => {
      const sub = replacementFor(off);
      if (!sub) return false;
      bench.splice(bench.indexOf(sub), 1);
      occupiedSlots.set(sub.id, occupiedSlots.get(off.id) ?? off.pos);
      perf[off.id].subbedOff = at; perf[off.id].minutes = at - (perf[off.id].subbedOn ?? 0); if (injured) perf[off.id].injured = true;
      conditions[off.id] = Math.max(20, Math.round((off.condition ?? 100) - drop(off, perf[off.id].minutes)));
      perf[sub.id] = { playerId: sub.id, rating: 6.3 + rng.normal(0, 0.3), goals: 0, assists: 0, minutes: 90 - at, subbedOn: at };
      conditions[sub.id] = Math.max(20, Math.round((sub.condition ?? 100) - drop(sub, 90 - at)));
      return true;
    };
    let subs = 0;
    // Sample injury hazards in intervals separated by tactical windows. Each
    // interval uses the players actually present at its midpoint and their
    // estimated accumulated fatigue. Keep the quick model event-based.
    const participants = [...s.xi, ...s.bench];
    const activeAt = (p: Player, at: number) => {
      const r = perf[p.id];
      return r && r.card !== 'red' && (r.subbedOn ?? 0) <= at && (r.subbedOff === undefined || at < r.subbedOff);
    };
    const injuryWeight = (p: Player, at: number) => quickInjuryWeight(
      Math.max(20, (p.condition ?? 100) - drop(p, at - (perf[p.id].subbedOn ?? 0))),
      p.hidden.injuryProneness ?? 10,
    );
    let previous = 0;
    for (const [at, limit] of [[30, 0], [60, 2], [70, 2], [80, 1], [90, 0]] as const) {
      const midpoint = (previous + at) / 2;
      const exposed = participants.filter((p) => activeAt(p, midpoint));
      const risk = exposed.reduce((sum, p) => sum + injuryWeight(p, midpoint), 0);
      const hazard = QUICK.injury / 11 * risk * (at - previous) / 90;
      if (exposed.length && rng.chance(1 - Math.exp(-hazard))) {
        const minute = rng.int(previous + 1, Math.min(at, 89));
        const active = participants.filter((p) => activeAt(p, minute));
        if (active.length) {
          const p = rng.weighted(active, (x) => injuryWeight(x, minute));
          perf[p.id].injured = true;
          if (subs < 5 && bringOn(p, minute, true)) subs++;
          else {
            perf[p.id].subbedOff = minute;
            perf[p.id].minutes = minute - (perf[p.id].subbedOn ?? 0);
            conditions[p.id] = Math.max(20, Math.round((p.condition ?? 100) - drop(p, perf[p.id].minutes)));
          }
        }
      }
      previous = at;
      for (let n = 0; n < limit && subs < 5; n++) {
        // Estimate fitness at the decision minute, not at full time. Quick matches
        // lack chronological performance ratings, so use fitness and slot value.
        const threshold = at === 60 ? 83 : at === 70 ? 81 : 79;
        const candidates = s.xi.filter((p) => perf[p.id].subbedOff === undefined && occupiedSlots.get(p.id) !== 'GK' && POS_GROUP[p.pos] !== 'GK')
          .map((p) => ({ p, fitness: Math.max(20, (p.condition ?? 100) - drop(p, at)) }))
          .filter(({ fitness }) => fitness <= threshold)
          .sort((a, b) => a.fitness - b.fitness);
        const tired = candidates.find(({ p, fitness }) => {
          const sub = replacementFor(p);
          if (!sub) return false;
          const slot = occupiedSlots.get(p.id) ?? p.pos;
          const current = p.ability * fitFor(p, slot) * conditionFactor(fitness);
          const fresh = sub.ability * fitFor(sub, slot) * conditionFactor(sub.condition ?? 100);
          return quickRotationEligible(at, fitness, current, fresh, sub.condition ?? 100);
        })?.p;
        if (!tired) break;
        const fitness = Math.max(20, (tired.condition ?? 100) - drop(tired, at));
        const propensity = quickRotationPropensity(fitness);
        if (propensity < 1 && !rng.chance(propensity)) continue;
        if (!bringOn(tired, at)) break;
        subs++;
      }
    }
    // Attribute goals only after the complete playing-time intervals are known.
    // At the minute of a change, the incoming player is eligible, the outgoing one is not.
    const played = participants.filter((p) => perf[p.id]);
    for (const minute of goalMinutes) {
      const active = played.filter((p) => {
        const r = perf[p.id];
        return (r.subbedOn ?? 0) <= minute && (r.subbedOff === undefined || minute < r.subbedOff);
      });
      const sc = rng.weighted(active, (p) => (SCORER[POS_GROUP[p.pos]] ?? 1) * ((p.attributes.Finishing ?? 10) / 10) + 0.02);
      perf[sc.id].goals++;
      const others = active.filter((p) => p.id !== sc.id);
      if (others.length && rng.chance(0.65)) {
        const as = rng.weighted(others, (p) => ((POS_GROUP[p.pos] === 'GK' ? 0.1 : 1) * (p.attributes.Passing ?? 10)) / 10);
        if (as) perf[as.id].assists++;
      }
      goals.push({ minute, si, id: sc.id, name: surname(sc.name) });
    }
  });
  // ratings: the engine's ingredients (goals, assists, cards, result, clean sheets)
  sides.forEach((s, si) => {
    const gf = score[si], ga = score[1 - si];
    const slots = slotsOf(s.formation);
    const participants = new Map([...s.xi, ...s.bench].map((p) => [p.id, p]));
    const xiAt = new Map(s.xi.map((p, k) => [p.id, k] as [string, number]));
    for (const r of Object.values(perf)) {
      const p = participants.get(r.playerId);
      if (!p) continue;
      const i = xiAt.get(r.playerId);
      const share = clamp(r.minutes / 90, 0, 1);
      let v = r.rating + 0.07 + r.goals * 1.1 + r.assists * 0.6 - (r.card === 'yellow' ? 0.2 : r.card === 'red' ? 1.2 : 0) + (gf > ga ? 0.35 : gf < ga ? -0.3 : 0) * share;
      const conceded = goals.filter((g) => g.si !== si && g.minute >= (r.subbedOn ?? 0) && (r.subbedOff === undefined || g.minute < r.subbedOff)).length;
      v += defensiveRatingBonus(i === undefined ? p.pos : slots[i] ?? p.pos, r.minutes, conceded);
      r.rating = Math.round(clamp(v, 4.5, 10) * 10) / 10;
    }
  });
  const running: [number, number] = [0, 0];
  for (const g of goals.sort((a, b) => a.minute - b.minute)) { running[g.si]++; events.push({ minute: g.minute, order: 0, type: 'goal', side: g.si ? 'away' : 'home', playerId: g.id, player: g.name, score: [...running] as [number, number], text: '' }); }
  events.sort((a, b) => a.minute - b.minute).forEach((e, i) => { e.order = i; });
  let pens: [number, number] | undefined, winnerId: string | undefined;
  if (o.knockout) {
    if (score[0] === score[1]) { const a = rng.int(3, 5), b = rng.int(1, a - 1); pens = rng.chance(0.5) ? [a, b] : [b, a]; }
    winnerId = score[0] > score[1] || (pens && pens[0] > pens[1]) ? home.id : away.id;
  }
  const mid = clamp(50 + (th - ta) * 0.45, 25, 75);
  const list = (s: QuickSide) => { const ids = new Set([...s.xi, ...s.bench].map((p) => p.id)); return Object.values(perf).filter((r) => ids.has(r.playerId)); };
  return {
    result: { tacticalSnapshot:{model:'quick',sides:[{formation:home.formation},{formation:away.formation}]}, score, pens, winnerId, events, stats: { ...stats, possession: [Math.round(mid), 100 - Math.round(mid)], passAcc: [Math.round(clamp(72 + (th - 100) * 0.25, 55, 95)), Math.round(clamp(72 + (ta - 100) * 0.25, 55, 95))] }, ratings: { home: list(home), away: list(away) } },
    conditions,
  };
}

/* What a player is worth on the market.

   valueFor (world.ts) is the player himself: current ability, how much of his potential the market prices in at his
   age, and age itself. marketValue adds his situation: years left on his contract, last season's form, the stature of
   his club, his position and any long injury. Every factor is 1 for a typical case (three years left, average form,
   a mid-sized club, an outfield player, fit), so prices stay on the scale budgets were set for. Awards won last season
   add a premium for the season after. */

import { awardPremium } from './awards';
import { seasonLabel, type GameState, type Player } from './types';
import { valueFor } from './world';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Seasons left after this one (0 = the contract ends this summer). */
export const yearsLeft = (p: Player, year: number) => p.contractEnd - year;

/** A long contract is worth more to the seller; an expiring one, much less. Matters less for older players. */
export function contractFactor(p: Player, year: number) {
  const y = yearsLeft(p, year);
  const f = y <= 0 ? 0.5 : y === 1 ? 0.78 : y === 2 ? 0.92 : y === 3 ? 1 : y === 4 ? 1.08 : 1.14;
  const weight = p.age >= 32 ? 0.5 : 1; // a veteran's fee is about his age more than his contract
  return 1 + (f - 1) * weight;
}

/** Last season's average rating (this season's once he has played ten games), 6.6 = typical. */
export function formFactor(p: Player) {
  const now = p.current.apps >= 10 ? { apps: p.current.apps, r: p.current.ratingSum / p.current.apps } : undefined;
  const last = p.career[0];
  const f = now ?? (last && last.apps && last.rating !== undefined ? { apps: last.apps, r: last.rating } : undefined);
  if (!f || !Number.isFinite(f.r)) return 1;
  const sure = Math.min(1, f.apps / 25);
  return clamp(1 + (f.r - 6.6) * 0.18 * sure, 0.85, 1.18);
}

/** Playing for a big club raises a player's profile (and his price); a small one lowers it. */
export const clubFactor = (reputation: number | undefined) => (reputation === undefined ? 0.9 : clamp(0.85 + reputation * 0.0023, 0.85, 1.07));

/** Goalkeepers cost less than outfield players of the same ability. */
export const positionFactor = (p: Player) => (p.pos === 'GK' ? 0.75 : 1);

/** A long injury takes something off. */
export const injuryFactor = (p: Player) => (p.injuredFor > 12 ? 0.8 : p.injuredFor > 4 ? 0.92 : 1);

export interface ValueOpts { /** The season to value him in (defaults to the current one). */ year?: number }

/** A player's market value in the game's base currency, rounded to 50k. */
export function marketValue(s: GameState, p: Player, o: ValueOpts = {}) {
  const year = o.year ?? s.year;
  const base = valueFor(p.ability, p.potential, p.age);
  const v = base * contractFactor(p, year) * formFactor(p) * clubFactor(s.clubs[p.clubId]?.reputation) * positionFactor(p) * injuryFactor(p)
    * awardPremium(p, seasonLabel(year - 1)); // last season's awards add to his price for this one
  return Math.max(25_000, Math.round(v / 50_000) * 50_000);
}

/** Brings every player's value up to date (contracts run down, form changes, players move). */
export function refreshValues(s: GameState, o: ValueOpts = {}) {
  for (const p of Object.values(s.players)) p.value = marketValue(s, p, o);
}

/** True when he joined his club this season: clubs don't sell a player they have just signed (a release clause still works). */
export const justSigned = (s: GameState, p: Player) => !p.loan && p.joined !== undefined && p.joined >= s.year;

/** Why the value is what it is, for the profile: interface text keys (translated by the screen) with their blanks. */
export function valueNotes(s: GameState, p: Player, seenPa = p.potential): Array<[string, Record<string, string | number>?]> {
  const out: Array<[string, Record<string, string | number>?]> = [];
  const y = yearsLeft(p, s.year);
  if (justSigned(s, p)) out.push(['Signed this season: not for sale until next summer']);
  if (y <= 0) out.push(['Contract ends this summer']);
  else if (y === 1) out.push(['One year left on his contract']);
  else if (y >= 3) out.push(['{0} years left on his contract', { 0: y + 1 }]);
  if (p.age <= 23 && seenPa - p.ability >= 20) out.push(['High potential']); // as far as your staff can tell
  if (p.age >= 31) out.push(['Past his peak age']);
  const f = formFactor(p);
  if (f >= 1.05) out.push(['In good form']); else if (f <= 0.95) out.push(['Poor form']);
  if (injuryFactor(p) < 1) out.push(['Injured']);
  return out;
}

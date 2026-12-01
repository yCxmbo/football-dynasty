/* Potential Ability (PA), as in Football Manager.

   Current Ability (CA, 1–200) is how good a player is now; Potential Ability (PA, 1–200) is the most his CA can grow
   to. A player's PA can be fixed, or given as a negative code that stands for a range: at the start of each new save
   the game rolls a PA inside it, so the same wonderkid may become a world-beater in one save and a decent pro in
   another.

     -10 = 170–200   -95 = 160–190   -9 = 150–180   -85 = 140–170   -8 = 130–160   -75 = 120–150   -7 = 110–140
     -65 = 100–130   -6 = 90–120     -55 = 80–110   -5 = 70–100     -45 = 60–90    -4 = 50–80      -35 = 40–70
     -3 = 30–60      -25 = 20–50     -2 = 10–40     -15 = 1–30      -1 = 1–20

   Real players whose data gives no potential get a range from their age and ability the same way. */

import type { Rng } from './rng';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Every negative PA code: -1 to -10, and the half steps -15 to -95. */
export const PA_CODES: readonly number[] = [-1, -15, -2, -25, -3, -35, -4, -45, -5, -55, -6, -65, -7, -75, -8, -85, -9, -95, -10];
export const isPaCode = (v: number) => PA_CODES.includes(v);

/** The PA range a negative code stands for. */
export function paRange(code: number): [number, number] {
  const k = -code >= 11 ? -code / 10 : -code; // -95 → 9.5, -9 → 9
  const hi = Math.round(20 * k);
  return [clamp(hi - 30, 1, 200), clamp(code === -1 ? 20 : hi, 1, 200)];
}

/** A PA inside the code's range, likelier near the middle, never below his current ability. */
export function rollPotential(rng: Rng, code: number, ca: number) {
  const [lo, hi] = paRange(code);
  const pa = Math.round((rng.int(lo, hi) + rng.int(lo, hi)) / 2);
  return clamp(pa, ca, 200);
}

/** How far a player of this age is expected to grow, in CA points. */
export const expectedGrowth = (age: number) => (age <= 17 ? 40 : age >= 28 ? 0 : [35, 30, 25, 20, 15, 11, 8, 5, 3, 1][age - 18]);

/** The code whose range is centred nearest his expected ceiling. */
export function defaultPaCode(ca: number, age: number) {
  const target = ca + expectedGrowth(age);
  let best = PA_CODES[0], bd = Infinity;
  for (const c of PA_CODES) { const [lo, hi] = paRange(c); const d = Math.abs((lo + hi) / 2 - target); if (d < bd) { bd = d; best = c; } }
  return best;
}

/** A save's PA for a player given as `given` (a fixed PA, a negative code, or nothing). */
export function potentialFor(rng: Rng, ca: number, age: number, given?: number) {
  if (given !== undefined && given < 0) return rollPotential(rng, given, ca);
  if (given !== undefined) return clamp(Math.max(given, ca), 1, 200);
  return age >= 28 ? ca : rollPotential(rng, defaultPaCode(ca, age), ca);
}

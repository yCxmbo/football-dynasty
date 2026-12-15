import type { Player } from './types';
import type { createRng } from './rng';
import { POS_GROUP, abilityTracker, clamp, POSITION_WEIGHTS } from './ratings';

export function develop(rng: ReturnType<typeof createRng>, p: Player, apps: number) {
  let delta: number;
  // Growth is split: most happens in-season (training.ts developStep); this is the summer step.
  if (p.age <= 23) delta = 0.45 * ((p.potential - p.ability) * (0.18 + p.hidden.professionalism / 100 + Math.min(apps, 30) / 150) + rng.normal(0, 3));
  else if (p.age <= 28) delta = 0.45 * ((p.potential - p.ability) * 0.25 + rng.normal(0, 2));
  else if (p.age <= 30) delta = rng.normal(-1, 2);
  else delta = -rng.int(3, 9) - (p.age - 31) * 2;
  const target = clamp(Math.round(p.ability + delta), 20, p.age <= 28 ? p.potential : 200);
  const step = target > p.ability ? 1 : -1;
  const g = POSITION_WEIGHTS[POS_GROUP[p.pos]];
  const physical = ['Pace', 'Acceleration', 'Stamina', 'Agility', 'Natural Fitness'];
  let guard = 0;
  const ab = abilityTracker(p.attributes, p.pos);
  while (ab.ability !== target && guard++ < 200) {
    const pool = step < 0 && p.age > 30 ? physical.concat(g.key) : g.key.concat(g.imp, ['Decisions', 'Composure']);
    const a = rng.pick(pool);
    const nv = clamp(p.attributes[a] + step, 1, 20);
    if (nv === p.attributes[a]) continue;
    ab.change(a, nv - p.attributes[a]);
    p.attributes[a] = nv;
    const ca = ab.ability;
    if ((step > 0 && ca > target) || (step < 0 && ca < target)) break;
  }
  p.ability = ab.ability;
  if (p.ability > p.potential) p.potential = p.ability;
}


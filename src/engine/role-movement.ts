import type { SlotRole } from './roles';

export function roleMovement(roles: readonly (SlotRole | undefined)[]) {
  const active = roles.filter((r): r is SlotRole => !!r);
  const count = (ids: string[]) => active.filter(r => ids.includes(r.role)).length;
  const overlaps = active.filter(r => ['fb', 'wb', 'cwb'].includes(r.role) && r.duty === 'A').length;
  const inside = count(['if', 'iw', 'raum']);
  const inverted = count(['ifb', 'iwb', 'lib']);
  const cover = count(['anc', 'hb', 'cov']) + active.filter(r => ['dm','prp','td'].includes(r.role) && r.duty === 'D').length;
  const runners = count(['ss', 'sv', 'af', 'if', 'raum']) + active.filter(r => ['mez','lam'].includes(r.role) && r.duty === 'A').length;
  const dropping = count(['f9', 'dlf','sof']);
  const width = count(['w', 'wm', 'wb', 'cwb','cw']);
  const exposed = Math.max(0, overlaps + count(['sv', 'lib']) - cover);
  return {
    attack: 1 + Math.min(0.025, Math.min(overlaps, inside) * 0.008 + Math.min(dropping, runners) * 0.009),
    midfield: 1 + Math.min(0.018, Math.min(inverted, width) * 0.006),
    transitionDefence: 1 - Math.min(0.04, exposed * 0.012),
  };
}

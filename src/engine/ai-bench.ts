import type { Player } from './types';
import { available, fitFor, slotsOf, type Formation } from './match';
import { aiSelectionFactor } from './ai-selection';

const units = [['GK'], ['CB'], ['LB', 'RB', 'LWB', 'RWB'], ['DM', 'CM', 'AM'], ['LW', 'RW', 'LM', 'RM'], ['ST']];

/** Select from eligible candidates, checking the whole tentative bench
 * against competition limits after every addition. */
export function pickAIBench(squad: readonly Player[], xi: readonly Player[], formation: Formation, pressure: number, limit: number, allowed: (bench: Player[]) => boolean = () => true): Player[] {
  const used = new Set(xi.map(p => p.id));
  const pool = squad.filter(p => p.squad === 'First team' && available(p) && !used.has(p.id));
  const slots = [...new Set(slotsOf(formation))];
  const relevant = units.map(unit => unit.filter(slot => slots.includes(slot))).filter(unit => unit.length);
  const bench: Player[] = [];
  const readiness = (p: Player) => p.ability * aiSelectionFactor(p, pressure) * Math.max(0.5, (p.condition ?? 100) / 100);
  const add = (candidates: Player[], score: (p: Player) => number) => {
    if (bench.length >= limit) return;
    const next = candidates.filter(p => !used.has(p.id)).sort((a,b) => score(b)-score(a) || a.id.localeCompare(b.id)).find(p => allowed([...bench,p]));
    if (next) { bench.push(next); used.add(next.id); }
  };
  add(pool.filter(p => p.pos === 'GK'), readiness);
  for (const unit of relevant.filter(u => !u.includes('GK'))) {
    add(pool.filter(p => p.pos !== 'GK' && unit.some(slot => fitFor(p, slot) >= 0.9)), p => readiness(p) * Math.max(...unit.map(slot => fitFor(p, slot))));
  }
  while (bench.length < limit) {
    const before = bench.length;
    add(pool.filter(p => p.pos !== 'GK'), p => readiness(p) * (1 + slots.filter(slot => slot !== 'GK' && fitFor(p, slot) >= 0.9).length * 0.025));
    if (before === bench.length) break;
  }
  return bench;
}

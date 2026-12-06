import { fitFor, improveLineup, slotsOf, type Formation } from './match';
import type { Player } from './types';
import type { AIIdentity } from './ai-identity';

export const FORMATION_PREFERENCES: Record<AIIdentity, readonly Formation[]> = {
  balanced: ['4-2-3-1', '4-4-2'],
  possession: ['4-3-3 DM', '4-3-3'],
  pressing: ['4-2-3-1', '4-3-3'],
  counter: ['5-3-2', '4-1-4-1'],
  direct: ['4-4-2', '3-5-2'],
  wide: ['4-3-3', '3-4-3'],
};

/** Reorder the selected eleven only; do not silently change bench or selection eligibility. */
export function chooseAIFormation(identity: AIIdentity, current: Formation, xi: Player[]): { formation: Formation; xi: Player[] } {
  if (xi.length !== 11 || new Set(xi.map(p => p.id)).size !== 11) return { formation: current, xi };
  const byId = new Map(xi.map(p => [p.id, p]));
  const ids = xi.map(p => p.id);
  const score = (f: Formation, players: Player[]) => players.reduce((sum, p, i) => sum + p.ability * fitFor(p, slotsOf(f)[i]), 0);
  let best = { formation: current, xi }, bestScore = score(current, xi);
  for (const [rank, formation] of FORMATION_PREFERENCES[identity].entries()) {
    const ordered = improveLineup(ids, slotsOf(formation), xi).map(id => byId.get(id)!);
    if (ordered.some(p => !p)) continue;
    const value = score(formation, ordered) * (rank === 0 ? 1.012 : 1.006);
    if (value > bestScore + 0.01) { best = { formation, xi: ordered }; bestScore = value; }
  }
  return best;
}

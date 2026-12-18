import type { Player } from './types';

/** Snapshot teammate influence before any player is updated, avoiding order-dependent morale. */
export function dressingRoomInfluence(squad: readonly Player[]): Map<string, number> {
  const rows = squad.map(p => {
    const leadership = Math.max(1, Math.min(20, p.attributes?.Leadership ?? 10));
    const weight = p.age >= 23 && leadership >= 16 ? 3 : 1;
    const mood = p.morale === 'high' ? 1 : p.morale === 'low' ? -1 : 0;
    const concern = Math.max(0, Math.min(100, p.dailyDissatisfaction?.score ?? 0));
    return { id: p.id, weight, signal: Math.max(-1, mood - Math.max(0, concern - 50) / 100) };
  });
  const weight = rows.reduce((sum, r) => sum + r.weight, 0);
  const signal = rows.reduce((sum, r) => sum + r.weight * r.signal, 0);
  return new Map(rows.map(r => [r.id, weight > r.weight ? 0.12 * (signal - r.weight * r.signal) / (weight - r.weight) : 0]));
}

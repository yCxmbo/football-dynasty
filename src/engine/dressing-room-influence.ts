import type { Player } from './types';

/** Snapshot teammate influence before any player is updated, avoiding order-dependent morale. */
export function dressingRoomInfluence(squad: readonly Player[], year?: number): Map<string, number> {
  const rows = squad.map(p => {
    const leadership = Math.max(1, Math.min(20, p.attributes?.Leadership ?? 10));
    const weight = p.age >= 23 && leadership >= 16 ? 3 : 1;
    const mood = p.morale === 'high' ? 1 : p.morale === 'low' ? -1 : 0;
    const concern = Math.max(0, Math.min(100, p.dailyDissatisfaction?.score ?? 0));
    return { id: p.id, weight, signal: Math.max(-1, mood - Math.max(0, concern - 50) / 100) };
  });
  const weight = rows.reduce((sum, r) => sum + r.weight, 0);
  const signal = rows.reduce((sum, r) => sum + r.weight * r.signal, 0);
  if (year === undefined) return new Map(rows.map(r => [r.id, weight > r.weight ? 0.12 * (signal - r.weight * r.signal) / (weight - r.weight) : 0]));
  return new Map(rows.map((r,i) => {
    let total = 0, mood = 0;
    rows.forEach((q,j) => {
      if (i === j) return;
      const w = q.weight * (1 + teammateAffinity(squad[i], squad[j], year));
      total += w; mood += w * q.signal;
    });
    return [r.id, total ? 0.12 * mood / total : 0];
  }));
}

/** Affinity is derived from current teammates, not persisted as a friendship history. */
export function teammateAffinity(a: Player, b: Player, year: number): number {
  if (a.id === b.id || a.clubId !== b.clubId) return 0;
  const nationality = a.nationality && a.nationality === b.nationality ? 0.4 : 0;
  const age = Math.abs(a.age - b.age) <= 3 ? 0.25 : 0;
  const tenure = a.joined !== undefined && b.joined !== undefined ? Math.max(0, Math.min(3, year - Math.max(a.joined,b.joined))) / 3 * 0.35 : 0;
  return nationality + age + tenure;
}

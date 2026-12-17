import type { Player } from './types';

function stableTrait(id: string, salt: string): number {
  let hash = 2166136261;
  for (const ch of salt + ':' + id) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  return 1 + (hash >>> 0) % 20;
}
function normalized(value: number | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(1, Math.min(20, value)) : 10.5;
}
export function careerPersonality(p: Player): { ambition: number; loyalty: number } {
  return {
    ambition: normalized(p.hidden?.ambition ?? (p.id ? stableTrait(p.id, 'ambition') : undefined)),
    loyalty: normalized(p.hidden?.loyalty ?? (p.id ? stableTrait(p.id, 'loyalty') : undefined)),
  };
}
/** Ambition magnifies unmet playing-time expectations; loyalty moderates positive pressure. */
export function ambitionPlayingTimePressure(ambition: number): number {
  return 2 * (1 + 0.25 * (normalized(ambition) - 10.5) / 9.5);
}
export function loyaltyPressure(delta: number, loyalty: number): number {
  return delta > 0 ? delta * (1 - 0.2 * (normalized(loyalty) - 10.5) / 9.5) : delta;
}

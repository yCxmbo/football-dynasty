import type { AIIdentity } from './ai-identity';

export const RECRUITMENT_ATTRIBUTES: Record<AIIdentity, readonly string[]> = {
  balanced: [],
  possession: ['Passing', 'Technique', 'Vision'],
  pressing: ['Stamina', 'Work Rate', 'Teamwork'],
  counter: ['Pace', 'Acceleration', 'Off the Ball'],
  direct: ['Strength', 'Heading', 'Jumping Reach'],
  wide: ['Crossing', 'Dribbling', 'Acceleration'],
};

/** Small tie-breaker in ability-point units; never replaces eligibility or squad needs. */
export function recruitmentStyleBonus(identity: AIIdentity, player: { pos: string; attributes: Record<string, number> }): number {
  const keys = RECRUITMENT_ATTRIBUTES[identity];
  if (!keys.length || player.pos === 'GK') return 0;
  const average = keys.reduce((sum, key) => {
    const value = player.attributes[key];
    return sum + (Number.isFinite(value) ? Math.max(1, Math.min(20, value)) : 10);
  }, 0) / keys.length;
  return Math.max(-2, Math.min(2, (average - 10) * 0.2));
}

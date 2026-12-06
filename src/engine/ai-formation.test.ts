import { describe, it, expect } from 'vitest';
import { chooseAIFormation, FORMATION_PREFERENCES } from './ai-formation';
import { slotsOf } from './match';
import type { Player } from './types';
const eleven = slotsOf('4-3-3').map((pos, i) => ({ id: String(i), pos, positions: {}, ability: 100, condition: 100 } as unknown as Player));
describe('AI formation preferences', () => {
  it('keeps incomplete lineups unchanged', () => {
    const xi = eleven.slice(0, 10);
    expect(chooseAIFormation('counter', '4-3-3', xi)).toEqual({ formation: '4-3-3', xi });
  });
  it('preserves every starter without duplication', () => {
    for (const identity of Object.keys(FORMATION_PREFERENCES) as (keyof typeof FORMATION_PREFERENCES)[]) {
      const choice = chooseAIFormation(identity, '4-3-3', eleven);
      expect(choice.xi.map(p => p.id).sort()).toEqual(eleven.map(p => p.id).sort());
    }
  });
  it('prefers natural winger positions over unsuitable wingback shapes', () => {
    expect(chooseAIFormation('counter', '4-3-3', eleven).formation).toBe('4-3-3');
  });
  it('uses a preferred formation when equally suitable', () => {
    expect(chooseAIFormation('wide', '4-3-3', eleven).formation).toBe('4-3-3');
  });
});

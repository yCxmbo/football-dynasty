import { describe, it, expect } from 'vitest';
import { AI_IDENTITIES, identityFor, identityPlan } from './ai-identity';
import { DEFAULT_INSTRUCTIONS as base } from './instructions';
describe('AI tactical identity', () => {
  it('is deterministic and produces diverse identities', () => {
    expect(identityFor(' Club A ')).toBe(identityFor('club a'));
    const styles = new Set(Array.from({ length: 100 }, (_, i) => identityFor('Club ' + i)));
    expect(styles.size).toBe(AI_IDENTITIES.length);
  });
  it('distinguishes possession and direct play', () => {
    expect(identityPlan(base, 'possession', 1, 0, 1, 1).passing).toBe('short');
    expect(identityPlan(base, 'direct', 1, 0, 1, 1).passing).toBe('direct');
  });
  it('avoids pressing when tired or facing dangerous counters', () => {
    expect(identityPlan(base, 'pressing', 1, 0, 1, 0.7).press).toBe(base.press);
    expect(identityPlan(base, 'pressing', 1, 0, 1, 1, { onWin: 'counter' }).press).toBe(base.press);
    expect(identityPlan(base, 'pressing', 1, 0, 1, 1).press).toBe('high');
  });
  it('preserves urgent and underdog plans', () => {
    expect(identityPlan(base, 'wide', 75, -1, 1, 1)).toEqual(base);
    expect(identityPlan(base, 'wide', 1, 0, 0.8, 1)).toEqual(base);
  });
  it('does not force short passing against high pressure', () => {
    expect(identityPlan(base, 'possession', 1, 0, 1, 1, { press: 'high' }).passing).toBe(base.passing);
  });
});

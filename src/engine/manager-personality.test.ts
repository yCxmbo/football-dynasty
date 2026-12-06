import { describe, expect, it } from 'vitest';
import { identityFor, managerPersonality, identityPlan } from './ai-identity';
import { DEFAULT_INSTRUCTIONS } from './instructions';
describe('manager personality', () => {
  it('follows the manager ID independently of club', () => {
    const manager = 'manager-42';
    expect(managerPersonality(manager)).toEqual(managerPersonality(manager));
    expect(identityFor(manager)).toBe(identityFor(manager));
  });
  it('generates diverse risk and flexibility profiles', () => {
    const profiles = Array.from({ length: 100 }, (_, i) => managerPersonality('manager-' + i));
    expect(new Set(profiles.map(p => p.risk)).size).toBe(3);
    expect(new Set(profiles.map(p => p.flexible)).size).toBe(2);
  });
  it('preserves urgent scoreline decisions regardless of personality', () => {
    for (let i = 0; i < 20; i++) expect(identityPlan(DEFAULT_INSTRUCTIONS, 'pressing', 85, -1, 1, 1, undefined, String(i))).toEqual(DEFAULT_INSTRUCTIONS);
  });
});

import { describe, expect, it } from 'vitest';
import { recruitmentStyleBonus, RECRUITMENT_ATTRIBUTES } from './ai-recruitment';
import { AI_IDENTITIES } from './ai-identity';
describe('AI recruitment philosophy', () => {
  it('rewards attributes suited to each specialist identity', () => {
    for (const identity of AI_IDENTITIES.filter(x => x !== 'balanced')) {
      const attributes = Object.fromEntries(RECRUITMENT_ATTRIBUTES[identity].map(key => [key, 18]));
      expect(recruitmentStyleBonus(identity, { pos: 'CM', attributes })).toBeGreaterThan(0);
    }
  });
  it('distinguishes possession and pressing specialists', () => {
    const player = { pos: 'CM', attributes: { Passing: 18, Technique: 18, Vision: 18, Stamina: 5, 'Work Rate': 5, Teamwork: 5 } };
    expect(recruitmentStyleBonus('possession', player)).toBeGreaterThan(recruitmentStyleBonus('pressing', player));
  });
  it('keeps missing attributes, balanced managers and goalkeepers neutral', () => {
    expect(recruitmentStyleBonus('wide', { pos: 'CM', attributes: {} })).toBe(0);
    expect(recruitmentStyleBonus('balanced', { pos: 'CM', attributes: { Passing: 20 } })).toBe(0);
    expect(recruitmentStyleBonus('direct', { pos: 'GK', attributes: { Strength: 20 } })).toBe(0);
  });
  it('bounds extreme inputs', () => {
    for (const value of [-100, 100, NaN]) {
      const attributes = Object.fromEntries(RECRUITMENT_ATTRIBUTES.pressing.map(key => [key, value]));
      expect(Math.abs(recruitmentStyleBonus('pressing', { pos: 'CM', attributes }))).toBeLessThanOrEqual(2);
    }
  });
});

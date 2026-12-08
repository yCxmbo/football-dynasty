import { describe, expect, it } from 'vitest';
import { counterWage } from './transfers';

describe('personal contract counterproposal', () => {
  it('rounds the minimum acceptable wage upward', () => {
    expect(counterWage(10001, { signingBonus: 0, years: 3 }, false)).toBe(9600);
  });
  it('accounts for agent concessions and signing bonuses', () => {
    expect(counterWage(10000, { signingBonus: 52000, years: 1 }, true)).toBe(7700);
    expect(counterWage(10000, { signingBonus: 52000, years: 1 }, false)).toBe(8500);
  });
  it('never proposes a negative wage', () => {
    expect(counterWage(10000, { signingBonus: 1000000, years: 1 }, true)).toBe(0);
  });
});

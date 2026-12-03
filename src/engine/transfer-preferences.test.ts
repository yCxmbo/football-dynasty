import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { preferenceWageFactor, preferenceWeights, transferPriority } from './transfer-preferences';

describe('individual transfer preferences', () => {
  it('assigns stable and varied priorities without advancing game randomness', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const before = s.rngState;
    const players = Object.values(s.players).slice(0, 100);
    const priorities = players.map(p => transferPriority(s, p));
    expect(new Set(priorities).size).toBe(4);
    expect(players.map(p => transferPriority(s, p))).toEqual(priorities);
    expect(s.rngState).toBe(before);
  });
  it('distinguishes playing time, prestige and financial priorities', () => {
    expect(preferenceWeights('playing time', 25).role).toBeGreaterThan(preferenceWeights('balanced', 25).role);
    expect(preferenceWeights('ambition', 25).prestige).toBeGreaterThan(preferenceWeights('balanced', 25).prestige);
    expect(preferenceWeights('ambition', 25).continental).toBeGreaterThan(preferenceWeights('balanced', 25).continental);
    expect(preferenceWeights('earnings', 25).wage).toBeGreaterThan(preferenceWeights('balanced', 25).wage);
    expect(preferenceWeights('balanced', 19).role).toBeGreaterThan(preferenceWeights('balanced', 25).role);
    expect(preferenceWeights('balanced', 32).wage).toBeGreaterThan(preferenceWeights('balanced', 25).wage);
  });
  it('applies modest wage premiums and concessions based on the move', () => {
    expect(preferenceWageFactor('playing time', 0, 1)).toBeCloseTo(1.05);
    expect(preferenceWageFactor('playing time', 0, -1)).toBeCloseTo(0.97);
    expect(preferenceWageFactor('ambition', 100, 0)).toBeCloseTo(0.96);
    expect(preferenceWageFactor('ambition', -100, 0)).toBeCloseTo(1.06);
    expect(preferenceWageFactor('earnings', 0, 0)).toBeCloseTo(1.04);
    expect(preferenceWageFactor('balanced', 0, 0)).toBe(1);
  });
});

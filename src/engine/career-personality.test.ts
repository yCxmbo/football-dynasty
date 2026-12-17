import { expect, it } from 'vitest';
import { careerPersonality, ambitionPlayingTimePressure, loyaltyPressure } from './career-personality';
import type { Player } from './types';
it('derives stable bounded traits for existing players', () => {
  const p = { id: 'player-42' } as Player;
  const traits = careerPersonality(p);
  expect(careerPersonality({ ...p })).toEqual(traits);
  for (const n of Object.values(traits)) { expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(20); }
  expect(careerPersonality({} as Player)).toEqual({ ambition: 10.5, loyalty: 10.5 });
});
it('honors explicit traits and moderates only relevant pressure', () => {
  const p = { id: 'player-42', hidden: { ambition: 20, loyalty: 1 } } as Player;
  expect(careerPersonality(p)).toEqual({ ambition: 20, loyalty: 1 });
  expect(ambitionPlayingTimePressure(1)).toBe(1.5);
  expect(ambitionPlayingTimePressure(20)).toBe(2.5);
  expect(loyaltyPressure(5, 1)).toBe(6);
  expect(loyaltyPressure(5, 20)).toBe(4);
  expect(loyaltyPressure(-5, 1)).toBe(-5);
});

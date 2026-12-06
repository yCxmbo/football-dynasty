import { describe, expect, it } from 'vitest';
import { openPlayShotProfile, tacticalShotVolume } from './chance-quality';
describe('tactical shot selection', () => {
  it('preserves balanced baseline', () => {
    expect(tacticalShotVolume()).toBe(1);
    expect(openPlayShotProfile(0.02, 0.15, 1)).toEqual({ probability: 0.15, quality: 0.02 / 0.15 });
  });
  it('trades volume for quality without increasing expected goals', () => {
    const patient = openPlayShotProfile(0.02, 0.15, tacticalShotVolume({ finalThird: 'patient' }));
    const shoot = openPlayShotProfile(0.02, 0.15, tacticalShotVolume({ finalThird: 'shoot' }));
    expect(patient.probability).toBeLessThan(shoot.probability);
    expect(patient.quality).toBeGreaterThan(shoot.quality);
    for (const p of [patient, shoot]) expect(p.probability * p.quality).toBeCloseTo(0.02);
  });
  it('creates more selective counters against high lines', () => {
    expect(tacticalShotVolume({ onWin: 'counter' }, { line: 'high' })).toBeLessThan(1);
  });
  it('bounds extreme probabilities', () => {
    expect(openPlayShotProfile(2, 3, 1.22)).toEqual({ probability: 1, quality: 1 });
    expect(openPlayShotProfile(0, 0, 1)).toEqual({ probability: 0, quality: 0 });
    expect(openPlayShotProfile(0.5, 0.1, 0.82)).toEqual({ probability: 0.5, quality: 1 });
  });
});

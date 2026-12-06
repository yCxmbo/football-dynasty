import { describe, expect, it } from 'vitest';
import { pressingCapacity, pressingAdjustment, transitionExposure, passingPressure } from './pressing';
const player = (condition: number, skill = 10) => ({ condition, attrs: { Stamina: skill }, fa: { 'Work Rate': skill, Teamwork: skill } });
describe('pressing execution', () => {
  it('keeps fresh average players neutral', () => expect(pressingCapacity([player(100)])).toBe(1));
  it('rewards skilled players and penalizes fatigue', () => {
    expect(pressingCapacity([player(100, 18)])).toBeGreaterThan(1);
    expect(pressingCapacity([player(40, 18)])).toBeLessThan(1);
  });
  it('weakens pressing suppression as players tire', () => {
    expect(pressingAdjustment({ press: 'high' }, 0.6)).toBeGreaterThan(1);
    expect(pressingAdjustment({ press: 'high' }, 1.2)).toBeLessThan(1);
    expect(pressingAdjustment(undefined, 0.6)).toBe(1);
  });
  it('exposes tired high lines to counters', () => {
    expect(transitionExposure({ line: 'high', press: 'high' }, { onWin: 'counter' }, 0.6)).toBeLessThan(1);
    expect(transitionExposure({ line: 'deep', press: 'high' }, { onWin: 'counter' }, 0.6)).toBe(1);
  });
  it('reduces passing accuracy under pressure, especially short passing', () => {
    const penalty = (passing: 'short' | 'direct') => passingPressure({ passing }, undefined, 1) - passingPressure({ passing }, { press: 'high' }, 1);
    expect(penalty('short')).toBeGreaterThan(penalty('direct'));
    expect(passingPressure(undefined, undefined, 1)).toBe(0);
  });
});

import { describe, expect, it } from 'vitest';
import { instructionEffects, withDefaults } from './instructions';

describe('advanced tactical instructions', () => {
  it('preserves neutral legacy defaults', () => {
    expect(instructionEffects()).toEqual({ atk: 1, def: 1, mid: 1, oppMid: 1, fatigue: 1, corners: 1, fouls: 1, chaos: 1 });
    expect(withDefaults().defWidth).toBe('mixed');
  });
  it('trades defensive cover for overlapping runs', () => {
    const e = instructionEffects({ overlap: 'overlap' });
    expect(e.corners).toBeGreaterThan(1);
    expect(e.def).toBeLessThan(1);
    expect(e.fatigue).toBeGreaterThan(1);
  });
  it('makes short distribution vulnerable to pressing', () => {
    expect(instructionEffects({ distribution: 'short' }, { press: 'high' }).mid).toBeLessThan(instructionEffects({ distribution: 'short' }).mid);
  });
  it('exposes narrow defensive shapes to wide attacks', () => {
    expect(instructionEffects({ defWidth: 'narrow' }, { approach: 'flanks' }).def).toBeLessThan(instructionEffects({ defWidth: 'narrow' }, { approach: 'middle' }).def);
  });
  it('reduces attacking threat when slowing play', () => {
    expect(instructionEffects({ timeWasting: 'slow' }).atk).toBeLessThan(1);
    expect(instructionEffects({ timeWasting: 'slow' }).chaos).toBeLessThan(1);
  });
  it('trades midfield control for creativity', () => {
    expect(instructionEffects({ creativity: 'expressive' }).atk).toBeGreaterThan(1);
    expect(instructionEffects({ creativity: 'expressive' }).mid).toBeLessThan(1);
  });
  it('rewards crossing styles against suitable opponents', () => {
    expect(instructionEffects({ crossing: 'high' }, { block: 'low' }).corners).toBeGreaterThan(1);
    expect(instructionEffects({ crossing: 'low' }, { line: 'high' }).atk).toBeGreaterThan(1);
  });
});

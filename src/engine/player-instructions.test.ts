import { describe, it, expect } from 'vitest';
import { compatibleInstructions, instrEffect, rolesFor } from './roles';
describe('expanded player instructions', () => {
  it('offers Raumdeuter on the wings', () => {
    expect(rolesFor('LW').some(r => r.id === 'raum')).toBe(true);
    expect(rolesFor('CB').some(r => r.id === 'raum')).toBe(false);
  });
  it('filters incompatible instructions', () => {
    expect(compatibleInstructions('anc', { roam: 'yes', width: 'wide', pass: 'safer' })).toEqual({ pass: 'safer' });
    expect(compatibleInstructions('w', { cross: 'byline', width: 'wide' })).toEqual({ cross: 'byline', width: 'wide' });
  });
  it('keeps defaults neutral', () => expect(instrEffect(undefined, {})).toEqual({ def: 1, mid: 1, att: 1 }));
  it('trades defensive cover for byline runs', () => {
    const e = instrEffect({ cross: 'byline' }, { Crossing: 18, Technique: 18 });
    expect(e.att).toBeGreaterThan(1);
    expect(e.def).toBeLessThan(1);
  });
  it('rewards skilled roaming but costs defensive structure', () => {
    const e = instrEffect({ roam: 'yes' }, { 'Off the Ball': 18, Decisions: 18 });
    expect(e.att).toBeGreaterThan(1);
    expect(e.def).toBeLessThan(1);
  });
});

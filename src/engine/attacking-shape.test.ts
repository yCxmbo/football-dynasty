import { describe, it, expect } from 'vitest';
import { newGame } from './game';
import { saveActive, switchTactic } from './tactics';
describe('attacking shape', () => {
  it('stores attacking and defensive shapes independently per tactic', () => {
    const s = newGame({ seed: 77, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    saveActive(s, { formation: '4-3-3', attFormation: '3-4-3', defFormation: '4-1-4-1' });
    expect(s.attFormation).toBe('3-4-3');
    expect(s.defFormation).toBe('4-1-4-1');
    switchTactic(s, 1);
    expect(s.attFormation).toBeUndefined();
    switchTactic(s, 0);
    expect(s.attFormation).toBe('3-4-3');
    saveActive(s, { attFormation: null });
    expect(s.attFormation).toBeUndefined();
    expect(s.defFormation).toBe('4-1-4-1');
  });
});

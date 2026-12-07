import { describe, expect, it } from 'vitest';
import { changePhaseShape, type LiveMatch } from './live';
const match = () => ({ done: false, home: { formation: '4-3-3', xi: ['gk', null, 'cb'], roles: [{ role: 'gk', duty: 'D' }], subsUsed: 2 }, away: { formation: '4-4-2' } } as unknown as LiveMatch);
describe('live phase shapes', () => {
  it('changes each phase independently without rearranging players', () => {
    const lm = match(), xi = lm.home.xi, roles = lm.home.roles;
    changePhaseShape(lm, 'home', 'attack', '3-4-3');
    changePhaseShape(lm, 'home', 'defence', '4-1-4-1');
    expect(lm.home.attFormation).toBe('3-4-3');
    expect(lm.home.defFormation).toBe('4-1-4-1');
    expect(lm.home.xi).toBe(xi);
    expect(lm.home.roles).toBe(roles);
    expect(lm.home.subsUsed).toBe(2);
    expect(lm.away.attFormation).toBeUndefined();
  });
  it('clears a phase when returning to the base shape', () => {
    const lm = match();
    changePhaseShape(lm, 'home', 'attack', '3-4-3');
    changePhaseShape(lm, 'home', 'attack', '4-3-3');
    expect(lm.home.attFormation).toBeUndefined();
  });
  it('does not change completed matches', () => {
    const lm = match();
    lm.done = true;
    changePhaseShape(lm, 'home', 'attack', '3-4-3');
    expect(lm.home.attFormation).toBeUndefined();
  });
});

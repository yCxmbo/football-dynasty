import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { activeShapes, familiarity, learnFromMatch, saveActive, weeklyFamiliarity } from './tactics';
const game = () => newGame({ seed: 77, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
describe('three-shape familiarity', () => {
  it('includes unfamiliar attacking shapes in the overall score', () => {
    const s = game();
    saveActive(s, { formation: '4-3-3', defFormation: null, attFormation: null });
    s.familiarity = { '4-3-3': 100, '3-4-3': 25 };
    const before = familiarity(s);
    saveActive(s, { attFormation: '3-4-3' });
    expect(familiarity(s)).toBeLessThan(before);
  });
  it('learns each distinct active formation once', () => {
    const s = game();
    saveActive(s, { formation: '4-3-3', attFormation: '3-4-3', defFormation: '3-4-3' });
    s.familiarity = { '4-3-3': 40, '3-4-3': 40 };
    expect(activeShapes(s)).toEqual(['4-3-3', '3-4-3']);
    learnFromMatch(s);
    expect(s.familiarity['3-4-3']).toBeGreaterThan(40);
    expect(s.familiarity['3-4-3']).toBe(s.familiarity['4-3-3']);
  });
  it('protects all active shapes from weekly decay', () => {
    const s = game();
    saveActive(s, { formation: '4-3-3', attFormation: '3-4-3', defFormation: '4-1-4-1' });
    s.familiarity = { '4-3-3': 60, '3-4-3': 60, '4-1-4-1': 60, '4-4-2': 60 };
    weeklyFamiliarity(s);
    expect(s.familiarity).toEqual({ '4-3-3': 60, '3-4-3': 60, '4-1-4-1': 60, '4-4-2': 59 });
  });
});

import { describe, expect, it } from 'vitest';
import type { GameState, Player } from './types';
import { currentRetirementPlan, plannedRetirements, progressRetirementPlans, retirementAge } from './retirement-plans';

function fixture() {
  const p = { id: 'veteran', clubId: 'a', age: 35, pos: 'CM', ability: 100,
    attributes: { 'Natural Fitness': 10 }, hidden: { injuryProneness: 10 } } as unknown as Player;
  const s = { experimentalIndependentRollover: true, players: { veteran: p },
    clubs: { a: { country: 'eng', league: 'eng1' }, b: { country: 'bra', league: 'bra1' } },
    independentDomesticSeasons: { eng1: { year: 2026 }, bra1: { year: 2027 } } } as unknown as GameState;
  return { s, p };
}
describe('retirement intentions', () => {
  it('announces once and targets the actual domestic season', () => {
    const { s, p } = fixture();
    expect(progressRetirementPlans(s, '2027-01-04')).toEqual([p]);
    expect(progressRetirementPlans(s, '2027-01-05')).toEqual([]);
    expect(currentRetirementPlan(s, p)?.season).toBe(2026);
    expect(plannedRetirements(s, 'eng', 2026)).toEqual([p]);
    expect(plannedRetirements(s, 'eng', 2027)).toEqual([]);
    expect(plannedRetirements(s, 'bra', 2027)).toEqual([]);
  });
  it('re-evaluates after transfers and never retires players with obligations', () => {
    const { s, p } = fixture();
    progressRetirementPlans(s, '2027-01-04');
    p.clubId = 'b';
    expect(currentRetirementPlan(s, p)).toBeUndefined();
    expect(progressRetirementPlans(s, '2027-01-05')).toEqual([p]);
    expect(currentRetirementPlan(s, p)?.season).toBe(2027);
    p.preContract = 'a';
    expect(plannedRetirements(s, 'bra', 2027)).toEqual([]);
    expect(progressRetirementPlans(s, '2027-01-06')).toEqual([]);
    expect(p.retirementPlan).toBeUndefined();
  });
  it('extends elite fit goalkeeper careers and shortens declining injury-prone careers', () => {
    const { p } = fixture();
    expect(retirementAge(p)).toBe(36);
    p.pos = 'GK'; p.ability = 150; p.attributes['Natural Fitness'] = 16;
    expect(retirementAge(p)).toBe(39);
    p.pos = 'CM'; p.ability = 65; p.attributes['Natural Fitness'] = 5; p.hidden.injuryProneness = 18;
    expect(retirementAge(p)).toBe(33);
  });
  it('does not predict another birthday already processed in the same calendar year', () => {
    const { s, p } = fixture();
    p.independentDevelopmentYear = 2027;
    expect(progressRetirementPlans(s, '2027-01-04')).toEqual([]);
    expect(progressRetirementPlans(s, '2028-01-04')).toEqual([p]);
  });
  it('does not change legacy careers', () => {
    const { s, p } = fixture();
    s.experimentalIndependentRollover = false;
    expect(progressRetirementPlans(s, '2027-01-04')).toEqual([]);
    expect(p.retirementPlan).toBeUndefined();
  });
});

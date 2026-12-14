import { describe, expect, it } from 'vitest';
import { contractSeasonYear, newContractEnd } from './contract-years';
import type { GameState } from './types';

const state = () => ({
  year: 2026, matchday: 1, calendar: [{}],
  clubs: { a: { league: 'a' }, b: { league: 'b' } },
  independentDomesticSeasons: { a: { year: 2028 } },
}) as unknown as GameState;

describe('domestic contract years', () => {
  it('uses the signing club season rather than global year', () => {
    const s = state();
    expect(contractSeasonYear(s, 'a')).toBe(2028);
    expect(newContractEnd(s, 'a', 3)).toBe(2030);
    expect(newContractEnd(s, 'b', 3)).toBe(2028);
  });
  it('uses the next domestic year for a completed season', () => {
    const s = state();
    s.independentDomesticSeasons!.a.finalizedYear = 2028;
    expect(newContractEnd(s, 'a', 3)).toBe(2031);
    s.independentDomesticSeasons!.a = { year: 2029 };
    expect(newContractEnd(s, 'a', 3)).toBe(2031);
  });
  it('does not use global calendar exhaustion for independent clubs', () => {
    const s = state();
    s.matchday = 2;
    expect(newContractEnd(s, 'a', 3)).toBe(2030);
    expect(newContractEnd(s, 'b', 3)).toBe(2029);
    delete s.independentDomesticSeasons;
    expect(newContractEnd(s, 'a', 3)).toBe(2029);
  });
});

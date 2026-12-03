import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { cupPrize, domesticCupMarket } from './finance';

describe('domestic cup market', () => {
  const setup = () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const league = s.world.leagues.find(l => l.tier === 1)!;
    return { s, league };
  };
  it('anchors the original awards and scales with top-flight broadcasting', () => {
    const { s, league } = setup();
    league.tv = 1_000_000;
    expect(domesticCupMarket(s, league.country)).toBe(1);
    league.tv = 250_000;
    expect(domesticCupMarket(s, league.country)).toBe(0.5);
    league.tv = 0;
    expect(domesticCupMarket(s, league.country)).toBe(0.25);
    league.tv = 9_000_000;
    expect(domesticCupMarket(s, league.country)).toBe(1.5);
  });
  it('preserves the main cup advantage and stage hierarchy', () => {
    const { s, league } = setup();
    league.tv = 250_000;
    s.comps['test-main'] = { id: 'test-main', name: 'Main', short: 'Main', kind: 'cup', country: league.country, main: true };
    s.comps['test-secondary'] = { id: 'test-secondary', name: 'Secondary', short: 'Secondary', kind: 'cup', country: league.country, main: false };
    expect(cupPrize(s, 'test-main', 'Winners')).toBe(2_000_000);
    expect(cupPrize(s, 'test-main', 'Final')).toBe(1_000_000);
    expect(cupPrize(s, 'test-secondary', 'Winners')).toBe(1_000_000);
    expect(cupPrize(s, 'test-main', 'Unknown')).toBe(0);
  });
  it('does not alter continental prizes', () => {
    const { s, league } = setup();
    league.tv = 250_000;
    s.comps['test-cont'] = { id: 'test-cont', name: 'Continental', short: 'Cont', kind: 'continental', rank: 2 };
    expect(cupPrize(s, 'test-cont', 'Winners')).toBe(7_500_000);
  });
});

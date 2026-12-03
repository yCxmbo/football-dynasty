import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { sponsorshipPerWeek, merchandisePerWeek } from './finance';

describe('commercial revenue', () => {
  const club = () => newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' }).clubs.ash;
  it('preserves the previous baseline at reputation 60', () => {
    const c = { ...club(), reputation: 60 };
    expect(sponsorshipPerWeek(c)).toBe(300000);
    expect(merchandisePerWeek(c)).toBe(120000);
  });
  it('widens the commercial revenue gap while preserving positive income', () => {
    const small = { ...club(), reputation: 30 };
    const elite = { ...club(), reputation: 90 };
    for (const revenue of [sponsorshipPerWeek, merchandisePerWeek]) {
      expect(revenue(small)).toBeGreaterThan(0);
      expect(revenue(elite)).toBeGreaterThan(3 * revenue(small));
    }
  });
  it('does not inflate commercial income simply by expanding the stadium', () => {
    const c = club();
    expect(merchandisePerWeek({ ...c, capacity: 95000 })).toBe(merchandisePerWeek(c));
    expect(sponsorshipPerWeek({ ...c, capacity: 95000 })).toBe(sponsorshipPerWeek(c));
  });
});

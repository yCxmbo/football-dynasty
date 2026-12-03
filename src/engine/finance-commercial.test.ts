import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { sponsorshipPerWeek, merchandisePerWeek, commercialCalibration } from './finance';

describe('commercial revenue', () => {
  const club = () => newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' }).clubs.ash;
  it('moderates the previous baseline at reputation 60', () => {
    const c = { ...club(), reputation: 60 };
    expect(sponsorshipPerWeek(c)).toBe(275000);
    expect(merchandisePerWeek(c)).toBe(110000);
  });
  it('widens the commercial revenue gap while preserving positive income', () => {
    const small = { ...club(), reputation: 30 };
    const elite = { ...club(), reputation: 90 };
    for (const revenue of [sponsorshipPerWeek, merchandisePerWeek]) {
      expect(revenue(small)).toBeGreaterThan(0);
      expect(revenue(elite)).toBeGreaterThan(2.5 * revenue(small));
    }
  });
  it('protects smaller clubs and bounds the commercial reduction', () => {
    expect(commercialCalibration(15)).toBe(1);
    expect(commercialCalibration(35)).toBe(1);
    expect(commercialCalibration(65)).toBeCloseTo(0.9);
    expect(commercialCalibration(95)).toBeCloseTo(0.8);
    expect(commercialCalibration(100)).toBeCloseTo(0.8);
  });
  it('does not inflate commercial income simply by expanding the stadium', () => {
    const c = club();
    expect(merchandisePerWeek({ ...c, capacity: 95000 })).toBe(merchandisePerWeek(c));
    expect(sponsorshipPerWeek({ ...c, capacity: 95000 })).toBe(sponsorshipPerWeek(c));
  });
});

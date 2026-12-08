import { describe, expect, it } from 'vitest';
import { domesticSeasonAnchor, fixtureDate, sharedSeasonAnchor } from './fixture-dates';

describe('fixture date planner', () => {
  it('preserves shared calendar dates across years, weeks and weekdays', () => {
    for (let year = 2026; year <= 2040; year++) {
      const legacy = new Date(Date.UTC(year, 7, 8));
      while (legacy.getUTCDay() !== 6) legacy.setUTCDate(legacy.getUTCDate() + 1);
      for (const week of [0, 1, 20, 38, 45]) for (const offset of [-3, 0, 1]) {
        expect(fixtureDate(sharedSeasonAnchor(year), week, offset)).toBe(
          new Date(legacy.getTime() + ((week - 1) * 7 + offset) * 86_400_000).toISOString().slice(0, 10),
        );
      }
    }
  });
  it('provides distinct provisional domestic opening dates', () => {
    expect(fixtureDate(domesticSeasonAnchor('eng', 2026), 1, 0)).toBe('2026-08-08');
    expect(fixtureDate(domesticSeasonAnchor('usa', 2026), 1, 0)).toBe('2026-02-21');
    expect(fixtureDate(domesticSeasonAnchor('bra', 2026), 1, 0)).toBe('2026-04-04');
    expect(fixtureDate(domesticSeasonAnchor('mex', 2026), 1, 0)).toBe('2026-07-04');
  });
  it('keeps UTC dates stable across leap days and year boundaries', () => {
    expect(fixtureDate(domesticSeasonAnchor('usa', 2028), 2, 3)).toBe('2028-03-07');
    expect(fixtureDate(sharedSeasonAnchor(2026), 23, 0)).toBe('2027-01-09');
  });
});

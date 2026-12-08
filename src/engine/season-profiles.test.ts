import { describe, expect, it } from 'vitest';
import { primaryRegistrationWindow, seasonProfile } from './season-profiles';

describe('domestic season profiles', () => {
  it('keeps European and fictional leagues on cross-year seasons', () => {
    for (const country of ['eng', 'esp', 'fictional', undefined]) {
      expect(seasonProfile(country).format).toBe('cross-year');
      expect(primaryRegistrationWindow(country, 2026).from.startsWith('2026-')).toBe(true);
    }
  });
  it('maps calendar-year primary windows to the correct calendar year', () => {
    expect(primaryRegistrationWindow('usa', 2026)).toMatchObject({ from: '2026-01-31', to: '2026-04-23', label: 'primary window' });
    expect(primaryRegistrationWindow('bra', 2026).from).toBe('2026-01-05');
    expect(primaryRegistrationWindow('arg', 2027).from).toBe('2027-01-02');
  });
  it('keeps Mexico split-season registration in June', () => {
    expect(seasonProfile('mex').format).toBe('split-season');
    expect(primaryRegistrationWindow('mex', 2026).from).toBe('2026-06-01');
  });
});

import { describe, expect, it } from 'vitest';
import { newGame, today } from './game';
import { openWindow, windowsFor } from './windows';

describe('career opening date', () => {
  it('starts on the selected club transfer opening without skipping fixtures', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const country = s.clubs.ash.country;
    const opening = windowsFor(country, s.year).find(w => w.name === 'Summer')!;
    expect(today(s)).toBe(opening.from);
    expect(openWindow(s, country)).toEqual(opening);
    expect(s.matchday).toBe(1);
    expect(today(s) <= s.calendar[0].date).toBe(true);
  });
  it('uses distinct opening dates for different countries', () => {
    expect(windowsFor('eng', 2026)[0].from).toBe('2026-06-16');
    expect(windowsFor('esp', 2026)[0].from).toBe('2026-07-01');
    expect(windowsFor('usa', 2026)[0].from).toBe('2026-07-24');
  });
});

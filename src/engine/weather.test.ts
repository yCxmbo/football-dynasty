import { describe, expect, it } from 'vitest';
import { conditionsFor, effectOf, styleFactor } from './weather';
import { newGame, nextUserFixture, forecast } from './game';

describe('weather and pitch', () => {
  it('is fixed per fixture, follows the climate, and has small effects', () => {
    expect(conditionsFor('eng', '2025-12-20', 'f1', 3)).toEqual(conditionsFor('eng', '2025-12-20', 'f1', 3));
    let heat = 0, snow = 0;
    for (let i = 0; i < 400; i++) { if (conditionsFor('ksa', '2025-07-10', `k${i}`, 3).weather === 'heat') heat++; if (conditionsFor('ksa', '2025-07-10', `k${i}`, 3).weather === 'snow') snow++; }
    expect(heat).toBeGreaterThan(150);
    expect(snow).toBe(0);
    expect(conditionsFor('eng', '2025-12-20', 'f1', 0).pitch).not.toBe('excellent');
    const wet = effectOf({ weather: 'heavy rain', temp: 6, pitch: 'heavy' });
    expect(wet.xg).toBeLessThan(1);
    expect(styleFactor(wet, { passing: 'short' })).toBeLessThan(styleFactor(wet, { passing: 'direct' }));
    expect(effectOf({ weather: 'heat', temp: 34, pitch: 'good' }).fatigue).toBeGreaterThan(1.2);
    const s = newGame({ seed: 2, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const f = nextUserFixture(s)!;
    expect(forecast(s, f)).toEqual(forecast(s, f));
  });
});

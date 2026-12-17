import { rehabilitationDays } from './rehabilitation-quality';
import { describe, expect, it } from 'vitest';
import { calibratedInjuryDays, INJURY_DURATION_RANGES } from './injury-duration-model';
import { newGame, today, addDays } from './game';
import { rehabilitateDaily } from './daily-injury';
import { recordInjury, injuryDuration } from './medical';

describe('injury duration calibration', () => {
  it('keeps all named injuries within their deterministic gameplay ranges', () => {
    for (const [type, [min, max]] of Object.entries(INJURY_DURATION_RANGES)) {
      for (let i = 0; i < 100; i++) {
        const seed = 'case-' + i;
        const days = calibratedInjuryDays(type, 4, seed);
        expect(days).toBeGreaterThanOrEqual(min);
        expect(days).toBeLessThanOrEqual(max);
        expect(calibratedInjuryDays(type, 4, seed)).toBe(days);
      }
    }
    expect(calibratedInjuryDays('Unknown injury', 4, 'seed')).toBe(12);
    expect(calibratedInjuryDays('Torn knee ligament', 8, 'seed')).toBeGreaterThan(calibratedInjuryDays('Knock', 1, 'seed'));
  });
  it('does not extend existing injury deadlines after a save reload', () => {
    const s = newGame({ seed: 73, userClubId: 'ash', managerName: 'Medical', currency: 'EUR', experimentalIndependentRollover: true });
    const p = Object.values(s.players).find(p => p.clubId === 'ash')!;
    p.injuredFor = 9;
    p.injuryReturnOn = addDays(today(s), 27);
    const loaded = JSON.parse(JSON.stringify(s)) as typeof s;
    rehabilitateDaily(loaded, addDays(today(s), 1));
    expect(loaded.players[p.id].injuryReturnOn).toBe(p.injuryReturnOn);
  });
  it('applies the named range to new injuries without changing match RNG', () => {
    const s = newGame({ seed: 73, userClubId: 'ash', managerName: 'Medical', currency: 'EUR', experimentalIndependentRollover: true });
    const p = Object.values(s.players).find(p => p.clubId === 'ash')!;
    p.injuredFor = 9;
    const rng = s.rngState;
    recordInjury(s, p, 'match');
    const [min, max] = INJURY_DURATION_RANGES[p.injury!.type];
    expect(injuryDuration(s, p).amount).toBeGreaterThanOrEqual(rehabilitationDays(s, p.clubId, min));
    expect(injuryDuration(s, p).amount).toBeLessThanOrEqual(rehabilitationDays(s, p.clubId, max));
    expect(s.rngState).toBe(rng);
  });
});

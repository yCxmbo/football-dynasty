import { rehabilitationDays } from './rehabilitation-quality';
import { describe, expect, it } from 'vitest';
import { newGame, today, addDays } from './game';
import { injuryDuration, injuryDurationText, recordInjury, rushBack } from './medical';

const opts = { seed: 73, userClubId: 'ash', managerName: 'Medical', currency: 'EUR' as const };

describe('injury duration presentation', () => {
  it('shows actual remaining calendar days rather than severity units', () => {
    const s = newGame({ ...opts, experimentalIndependentRollover: true });
    const p = Object.values(s.players).find(p => p.clubId === 'ash')!;
    p.injuredFor = 3;
    recordInjury(s, p, 'training');
    const days = injuryDuration(s, p).amount;
    expect(days).toBeGreaterThanOrEqual(rehabilitationDays(s, p.clubId, 10));
    expect(injuryDurationText(s, p)).toBe(days + ' days');
    expect(s.injuryLog?.[0].calendarDays).toBe(days);
    s.today = addDays(today(s), 2);
    expect(injuryDurationText(s, p)).toBe((days - 2) + ' days');
    rushBack(s, p.id);
    expect(injuryDurationText(s, p)).toBe(Math.ceil((days - 2) / 2) + ' days');
    expect(s.injuryLog?.[0].calendarDays).toBe(days);
  });
  it('retains match units for legacy careers and estimates unmigrated injuries', () => {
    const s = newGame(opts);
    const p = Object.values(s.players).find(p => p.clubId === 'ash')!;
    p.injuredFor = 1;
    recordInjury(s, p, 'training');
    expect(injuryDurationText(s, p)).toBe('1 match');
    expect(s.injuryLog?.[0].calendarDays).toBeUndefined();
    s.experimentalIndependentRollover = true;
    expect(injuryDuration(s, p)).toEqual({ amount: 3, unit: 'day' });
    expect(p.injuryReturnOn).toBeUndefined();
  });
});

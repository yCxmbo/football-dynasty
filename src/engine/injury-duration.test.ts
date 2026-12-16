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
    expect(injuryDurationText(s, p)).toBe('9 days');
    expect(s.injuryLog?.[0].calendarDays).toBe(9);
    s.today = addDays(today(s), 2);
    expect(injuryDurationText(s, p)).toBe('7 days');
    rushBack(s, p.id);
    expect(injuryDurationText(s, p)).toBe('4 days');
    expect(s.injuryLog?.[0].calendarDays).toBe(9);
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

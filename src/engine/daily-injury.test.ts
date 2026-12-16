import { describe, expect, it } from 'vitest';
import { newGame, advanceDay, today, addDays } from './game';
import { recordInjury, returnDate, rushBack } from './medical';
import { rehabilitateDaily } from './daily-injury';

const opts = { seed: 73, userClubId: 'ash', managerName: 'Medical', currency: 'EUR' as const, experimentalIndependentRollover: true };

describe('calendar injury rehabilitation', () => {
  it('recovers without fixtures and preserves the deadline across reload', () => {
    const s = newGame(opts);
    const p = Object.values(s.players).find(p => p.clubId === 'ash')!;
    p.injuredFor = 2;
    recordInjury(s, p, 'training');
    const date = today(s);
    expect(returnDate(s, p)).toBe(addDays(date, 6));
    const loaded = JSON.parse(JSON.stringify(s)) as typeof s;
    const q = loaded.players[p.id];
    rehabilitateDaily(loaded, addDays(date, 3));
    expect(q.injuredFor).toBe(1);
    rehabilitateDaily(loaded, addDays(date, 3));
    expect(q.injuredFor).toBe(1);
    rehabilitateDaily(loaded, addDays(date, 6));
    expect(q.injuredFor).toBe(0);
    expect(q.injuryReturnOn).toBeUndefined();
    expect(q.injury).toBeUndefined();
  });
  it('sets deadlines for AI players and migrates older injured players', () => {
    const s = newGame(opts);
    const p = Object.values(s.players).find(p => p.clubId !== 'ash' && s.clubs[p.clubId])!;
    p.injuredFor = 3;
    recordInjury(s, p, 'match');
    expect(p.injuryReturnOn).toBe(addDays(today(s), 9));
    delete p.injuryReturnOn;
    rehabilitateDaily(s, today(s));
    expect(p.injuryReturnOn).toBe(addDays(today(s), 9));
  });
  it('shortens calendar recovery on a rushed return and preserves relapse metadata', () => {
    const s = newGame(opts);
    const p = Object.values(s.players).find(p => p.clubId === 'ash')!;
    p.injuredFor = 4;
    recordInjury(s, p, 'match');
    rushBack(s, p.id);
    expect(returnDate(s, p)).toBe(addDays(today(s), 6));
    rehabilitateDaily(s, addDays(today(s), 6));
    expect(p.injuredFor).toBe(0);
    expect(p.injury?.rushed).toBe(true);
  });
  it('progresses during live daily simulation while legacy keeps slot-based injuries', () => {
    const s = newGame(opts);
    const p = Object.values(s.players).find(p => p.clubId === 'ash')!;
    p.injuredFor = 1;
    recordInjury(s, p, 'training');
    for (let i = 0; i < 3; i++) advanceDay(s);
    expect(p.injuredFor).toBe(0);
    const legacy = newGame({ ...opts, experimentalIndependentRollover: false });
    const q = Object.values(legacy.players).find(p => p.clubId === 'ash')!;
    q.injuredFor = 3;
    recordInjury(legacy, q, 'training');
    expect(q.injuryReturnOn).toBeUndefined();
  });
});

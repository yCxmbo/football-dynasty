import { describe, expect, it } from 'vitest';
import { newGame, today } from './game';
import { rehabilitationQuality, rehabilitationDays } from './rehabilitation-quality';
import { recordInjury, injuryDuration } from './medical';
import { rehabilitateDaily } from './daily-injury';

const opts = { seed: 73, userClubId: 'ash', managerName: 'Medical', currency: 'EUR' as const, experimentalIndependentRollover: true };

describe('medical rehabilitation quality', () => {
  it('improves estimated recovery with stronger physios and training facilities', () => {
    const s = newGame(opts);
    const physio = s.staff!.physio!;
    physio.rating = 1;
    s.clubs.ash.facilities = { training: 1, youth: 3 };
    const poor = rehabilitationDays(s, 'ash', 60);
    physio.rating = 20;
    s.clubs.ash.facilities.training = 5;
    expect(rehabilitationDays(s, 'ash', 60)).toBeLessThan(poor);
    expect(rehabilitationQuality(s, 'ash').factor).toBeGreaterThanOrEqual(0.7);
    expect(rehabilitationDays(s, 'ash', 1)).toBeGreaterThanOrEqual(1);
  });
  it('uses the owning club facilities and reputation proxy for AI clubs', () => {
    const s = newGame(opts);
    const club = Object.values(s.clubs).find(c => c.id !== 'ash')!;
    club.reputation = 20;
    club.facilities = { training: 1, youth: 3 };
    const poor = rehabilitationQuality(s, club.id);
    club.reputation = 90;
    club.facilities.training = 5;
    const good = rehabilitationQuality(s, club.id);
    expect(good.physio).toBeGreaterThan(poor.physio);
    expect(good.factor).toBeLessThan(poor.factor);
  });
  it('preserves previously recorded deadlines after staff changes and save reload', () => {
    const s = newGame(opts);
    const p = Object.values(s.players).find(p => p.clubId === 'ash')!;
    p.injuredFor = 5;
    recordInjury(s, p, 'match');
    const deadline = p.injuryReturnOn;
    const days = injuryDuration(s, p).amount;
    s.staff!.physio!.rating = 20;
    s.clubs.ash.facilities = { training: 5, youth: 3 };
    const loaded = JSON.parse(JSON.stringify(s)) as typeof s;
    rehabilitateDaily(loaded, today(s));
    expect(loaded.players[p.id].injuryReturnOn).toBe(deadline);
    expect(injuryDuration(loaded, loaded.players[p.id]).amount).toBe(days);
  });
  it('does not introduce calendar deadlines in standard careers', () => {
    const s = newGame({ ...opts, experimentalIndependentRollover: false });
    const p = Object.values(s.players).find(p => p.clubId === 'ash')!;
    p.injuredFor = 4;
    recordInjury(s, p, 'match');
    expect(p.injuryReturnOn).toBeUndefined();
    expect(injuryDuration(s, p)).toEqual({ amount: 4, unit: 'match' });
  });
});

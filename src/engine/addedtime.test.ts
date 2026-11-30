import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { neverGiveUp, newGame, startUserMatch } from './game';
import { minuteLabel, runToEnd, tick } from './live';

const game = (seed = 111) => {
  const w = builtinWorld();
  return newGame({ seed, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
};

describe('injury time', () => {
  it('2 to 7 minutes are added and played; minutes in it read 90+N', () => {
    const adds: number[] = [];
    for (let i = 0; i < 30; i++) {
      const s = game(120 + i);
      const lm = startUserMatch(s)!;
      runToEnd(lm);
      adds.push(lm.added!);
      expect(lm.added).toBeGreaterThanOrEqual(2);
      expect(lm.added).toBeLessThanOrEqual(7);
      expect(lm.minute).toBe(90 + lm.added!);
      expect(lm.events.some((e) => e.text === `${lm.added} minutes of added time.`)).toBe(true);
      expect(lm.events[lm.events.length - 1].text.startsWith('Full time') || lm.events[lm.events.length - 1].text.includes('penalties')).toBe(true);
    }
    expect(new Set(adds).size).toBeGreaterThan(1);
    expect(minuteLabel(93)).toBe('90+3');
    expect(minuteLabel(45)).toBe('45');
  });

  it('a goal late on that wins it is called out', () => {
    let found = false;
    for (let i = 0; i < 80 && !found; i++) {
      const lm = startUserMatch(game(200 + i))!;
      runToEnd(lm);
      found = lm.events.some((e) => e.text.startsWith('Late drama') && e.minute >= 88);
    }
    expect(found).toBe(true);
  });

  it('"never give up": after three comebacks a little more threat late on, only while behind', () => {
    const s = game();
    expect(neverGiveUp(s)).toBe(false);
    s.lateShows = { year: s.year, n: 3 };
    expect(neverGiveUp(s)).toBe(true);
    const lm = startUserMatch(s)!;
    const key = lm.home.user ? 'home' : 'away';
    expect(lm[key].resolve).toBeGreaterThan(1);
    expect(lm[key === 'home' ? 'away' : 'home'].resolve).toBeUndefined();
    while (lm.minute < 10) tick(lm);
  });
});

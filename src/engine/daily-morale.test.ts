import { describe, expect, it } from 'vitest';
import { newGame, today, advanceDay, addDays } from './game';
import { dailyMoralePressure, progressDailyMorale, applyDailyMorale } from './daily-morale';

const opts = { seed: 73, userClubId: 'ash', managerName: 'Morale', currency: 'EUR' as const, experimentalIndependentRollover: true };
const positive = { games: 0, form: 1, expectedShare: 0, atmosphere: 85, support: 0.7 };
const negative = { games: 5, form: -1, expectedShare: 0.75, atmosphere: 20, support: 0 };

describe('daily morale', () => {
  it('gradually improves or reduces morale under sustained conditions', () => {
    const s = newGame(opts);
    const p = Object.values(s.players).find(p => p.clubId === 'ash')!;
    p.morale = 'low'; p.injuredFor = 0; p.trainingFatigue = 0;
    for (let i = 0; i < 20; i++) progressDailyMorale(p, addDays(today(s), i), positive);
    expect(p.morale).toBe('high');
    for (let i = 0; i < 20; i++) progressDailyMorale(p, addDays(today(s), i), negative);
    expect(p.morale).toBe('low');
  });
  it('accounts for fatigue, injury and playing-time expectations', () => {
    const s = newGame(opts);
    const p = Object.values(s.players).find(p => p.clubId === 'ash')!;
    const date = today(s);
    p.injuredFor = 0; p.trainingFatigue = 0;
    const initial = dailyMoralePressure(p, date, positive);
    p.trainingFatigue = 70;
    expect(dailyMoralePressure(p, date, positive)).toBeLessThan(initial);
    p.trainingFatigue = 0;
    p.injuredFor = 2;
    expect(dailyMoralePressure(p, date, positive)).toBeLessThan(initial);
    p.injuredFor = 0;
    const unused = dailyMoralePressure(p, date, negative);
    p.developmentAppearances = [{fixtureId:'one', date:addDays(date,-1), minutes:90, friendly:false},{fixtureId:'two', date:addDays(date,-4), minutes:90, friendly:false},{fixtureId:'three', date:addDays(date,-8), minutes:90, friendly:false},{fixtureId:'four', date:addDays(date,-12), minutes:90, friendly:false}];
    expect(dailyMoralePressure(p,date,negative)).toBeGreaterThan(unused);
  });
  it('resets accumulated pressure after external morale changes', () => {
    const s = newGame(opts);
    const p = Object.values(s.players).find(p => p.clubId === 'ash')!;
    p.morale = 'ok'; p.dailyMorale = {observed:'low',credit:-2.9};
    progressDailyMorale(p,today(s),negative);
    expect(p.morale).toBe('ok');
    expect(p.dailyMorale.credit).toBeGreaterThan(-1);
  });
  it('processes once per date across reload and leaves world RNG unchanged', () => {
    const s = newGame(opts), date = today(s), rng = s.rngState;
    expect(applyDailyMorale(s,date)).toBeGreaterThan(0);
    expect(Object.values(s.players).filter(p=>p.clubId===s.userClubId && p.squad==='First team').every(p=>p.careerAmbition?.assessedOn===date)).toBe(true);
    expect(Object.values(s.players).some(p=>p.clubId!==s.userClubId && p.careerAmbition)).toBe(false);
    const loaded = JSON.parse(JSON.stringify(s)) as typeof s;
    expect(applyDailyMorale(loaded,date)).toBe(0);
    expect(loaded.players).toEqual(s.players);
    expect(s.rngState).toBe(rng);
  });
  it('integrates with live daily progression and isolates legacy careers', () => {
    const s = newGame(opts);
    advanceDay(s);
    expect(s.independentMoraleDate).toBe(today(s));
    const legacy = newGame({...opts,experimentalIndependentRollover:false});
    advanceDay(legacy);
    expect(legacy.independentMoraleDate).toBeUndefined();
  });
});

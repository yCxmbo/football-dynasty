import { describe, expect, it } from 'vitest';
import { newGame, advanceDay, today } from './game';
import { defaultTraining } from './training';
import { applyDailyTraining, dailyTrainingLoad } from './daily-training';
import {phaseKnowledge,phaseShapeKnowledge} from './phase-familiarity';
import { squadOf } from './index';

const opts = { seed: 73, userClubId: 'ash', managerName: 'Training', currency: 'EUR' as const, experimentalIndependentRollover: true };

describe('daily training workload', () => {
  it('responds to actual sessions, intensity, individual load and recovery days', () => {
    const s = newGame(opts);
    const p = squadOf(s, 'ash').find(p => p.squad === 'First team')!;
    p.trainingFatigue = 30;
    p.injuredFor = 0;
    const t = defaultTraining();
    t.intensity = 'low';
    const light = dailyTrainingLoad(t, p, 'Tue', false, false);
    t.intensity = 'high';
    expect(dailyTrainingLoad(t, p, 'Tue', false, false)).toBeGreaterThan(light);
    t.individualLoad = { [p.id]: 'heavy' };
    const heavy = dailyTrainingLoad(t, p, 'Tue', false, false);
    t.individualLoad[p.id] = 'light';
    expect(dailyTrainingLoad(t, p, 'Tue', false, false)).toBeLessThan(heavy);
    expect(dailyTrainingLoad(t, p, 'Tue', false, true)).toBeLessThan(dailyTrainingLoad(t, p, 'Tue', true, false));
    p.injuredFor = 2;
    expect(dailyTrainingLoad(t, p, 'Tue', false, false)).toBeLessThan(30);
  });
  it('processes each club date only once, including after save reload', () => {
    const s = newGame(opts);
    const date = today(s);
    expect(applyDailyTraining(s, 'ash', date, squadOf(s, 'ash'))).toBe(true);
    const loaded = JSON.parse(JSON.stringify(s)) as typeof s;
    const before = squadOf(loaded, 'ash').map(p => p.trainingFatigue);
    expect(applyDailyTraining(loaded, 'ash', date, squadOf(loaded, 'ash'))).toBe(false);
    expect(squadOf(loaded, 'ash').map(p => p.trainingFatigue)).toEqual(before);
  });
  it('rehearses only actual tactical days, not match or recovery days',()=>{
    const s=newGame(opts),squad=squadOf(s,'ash'),p=squad.find(p=>p.squad==='First team')!;
    p.injuredFor=0;
    s.training.week={Mon:['tactical'],Tue:['tactical'],Wed:['tactical'],Thu:['tactical'],Fri:['tactical'],Sat:['tactical'],Sun:['tactical']};
    s.fixtures=[];
    const shape=s.attFormation??s.formation,initial=phaseShapeKnowledge(phaseKnowledge(p),'attack',shape);
    expect(applyDailyTraining(s,'ash','2026-08-03',squad)).toBe(true);
    const learned=phaseShapeKnowledge(phaseKnowledge(p),'attack',shape);
    expect(learned).toBeGreaterThan(initial);
    expect(applyDailyTraining(s,'ash','2026-08-03',squad)).toBe(false);
    s.fixtures=[{id:'match',date:'2026-08-04',matchday:1,homeId:'ash',awayId:'other',comp:'league',round:'League'}];
    expect(applyDailyTraining(s,'ash','2026-08-04',squad)).toBe(true);
    expect(phaseShapeKnowledge(phaseKnowledge(p),'attack',shape)).toBe(learned);
    s.fixtures[0].result={score:[0,0]} as typeof s.fixtures[0]['result'];
    expect(applyDailyTraining(s,'ash','2026-08-05',squad)).toBe(true);
    expect(phaseShapeKnowledge(phaseKnowledge(p),'attack',shape)).toBe(learned);
  });
  it('executes scheduled workload in live experimental progression only', () => {
    const s = newGame(opts);
    advanceDay(s);
    expect(s.independentTrainingDates?.ash).toBe(today(s));
    expect(s.independentDailyQueue?.some(e => e.kind === 'training')).toBe(false);
    const legacy = newGame({ ...opts, experimentalIndependentRollover: false });
    advanceDay(legacy);
    expect(legacy.independentTrainingDates).toBeUndefined();
  });
});

import { describe, expect, it } from 'vitest';
import { newGame, today, addDays } from './game';
import { recordPlayingPromiseAppearances, settlePlayingPromises } from './media';
import { createRng } from './rng';
import type { Fixture } from './types';

const opts = { seed: 73, userClubId: 'ash', managerName: 'Promises', currency: 'EUR' as const, experimentalIndependentRollover: true };
describe('calendar playing promises', () => {
  it('counts competitive appearances once across season-stat resets and settles after the inclusive deadline', () => {
    const s = newGame(opts);
    const p = Object.values(s.players).find(p => p.clubId === 'ash')!;
    const date = today(s), due = addDays(date,42);
    s.promises = [{playerId:p.id, apps:10, byWeek:6, createdOn:date, dueOn:due, appearances:[]}];
    const f = { ...s.fixtures[0], homeId:'ash', comp:s.clubs.ash.league, date:addDays(date,2), tv:undefined, result:{ratings:{home:[{playerId:p.id,minutes:20}],away:[]}} } as unknown as Fixture;
    recordPlayingPromiseAppearances(s,f);
    recordPlayingPromiseAppearances(s,f);
    recordPlayingPromiseAppearances(s,{...f,id:'friendly',comp:'friendly'});
    recordPlayingPromiseAppearances(s,{...f,id:'second',date:addDays(date,20)});
    recordPlayingPromiseAppearances(s,{...f,id:'third',date:due});
    expect(s.promises[0].appearances).toHaveLength(3);
    p.current.apps=0; p.morale='low';
    s.today=due;
    settlePlayingPromises(s,createRng(1),99);
    settlePlayingPromises(s,createRng(1));
    expect(s.promises).toHaveLength(1);
    const loaded=JSON.parse(JSON.stringify(s)) as typeof s;
    loaded.today=addDays(due,1);
    settlePlayingPromises(loaded,createRng(1));
    expect(loaded.promises).toHaveLength(0);
    expect(loaded.players[p.id].morale).toBe('ok');
    const count=loaded.inbox.length;
    settlePlayingPromises(loaded,createRng(1));
    expect(loaded.inbox.length).toBe(count);
  });
  it('records a broken dated promise and preserves legacy weekly checks', () => {
    const s=newGame(opts), p=Object.values(s.players).find(p=>p.clubId==='ash')!;
    const date=today(s);
    s.promises=[{playerId:p.id,apps:0,byWeek:6,createdOn:addDays(date,-43),dueOn:addDays(date,-1),appearances:[]}];
    settlePlayingPromises(s,createRng(1));
    expect(p.brokenPromises).toBe(1);
    expect(s.transferListed).toContain(p.id);
    s.promises=[{playerId:p.id,apps:0,byWeek:6}];
    settlePlayingPromises(s,createRng(1));
    expect(s.promises).toHaveLength(1);
    p.current.apps=3;
    settlePlayingPromises(s,createRng(1),6);
    expect(s.promises).toHaveLength(0);
  });
});

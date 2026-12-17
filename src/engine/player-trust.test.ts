import { describe, expect, it } from 'vitest';
import { newGame, today, addDays } from './game';
import { adjustPlayerTrust, playerTrust, progressPlayerTrust } from './player-trust';
import { dailyMoralePressure } from './daily-morale';
import { talkTo } from './talks';

const opts = { seed: 73, userClubId: 'ash', managerName: 'Trust', currency: 'EUR' as const, experimentalIndependentRollover: true };
describe('individual manager trust', () => {
  it('bounds trust and isolates other clubs and standard careers', () => {
    const s = newGame(opts);
    const p = Object.values(s.players).find(p=>p.clubId==='ash')!;
    const q = Object.values(s.players).find(p=>p.clubId!=='ash')!;
    expect(playerTrust(s,p.id)).toBe(50);
    adjustPlayerTrust(s,p,100,today(s));
    expect(playerTrust(s,p.id)).toBe(100);
    adjustPlayerTrust(s,p,-200,today(s));
    expect(playerTrust(s,p.id)).toBe(0);
    adjustPlayerTrust(s,q,20,today(s));
    expect(playerTrust(s,q.id)).toBe(50);
    s.experimentalIndependentRollover=false;
    adjustPlayerTrust(s,p,20,today(s));
    expect(playerTrust(s,p.id)).toBe(0);
  });
  it('persists trust and processes daily drift once', () => {
    const s=newGame(opts), p=Object.values(s.players).find(p=>p.clubId==='ash')!;
    adjustPlayerTrust(s,p,10,today(s));
    p.morale='low';
    const loaded=JSON.parse(JSON.stringify(s)) as typeof s;
    const date=addDays(today(s),1);
    progressPlayerTrust(loaded,date);
    expect(playerTrust(loaded,p.id)).toBeCloseTo(59.88);
    progressPlayerTrust(loaded,date);
    expect(playerTrust(loaded,p.id)).toBeCloseTo(59.88);
  });
  it('influences daily morale and creates dated promises in private talks', () => {
    const s=newGame(opts), p=Object.values(s.players).find(p=>p.clubId==='ash')!;
    const ctx={games:0,form:0,expectedShare:0,atmosphere:50,support:0};
    expect(dailyMoralePressure(p,today(s),{...ctx,trust:80})).toBeGreaterThan(dailyMoralePressure(p,today(s),{...ctx,trust:20}));
    expect(talkTo(s,p.id,'promise').reaction).toBe('good');
    expect(s.promises?.[0].dueOn).toBe(addDays(today(s),42));
  });
});

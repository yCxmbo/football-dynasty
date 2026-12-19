import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import type { GameState } from './types';
import { refreshIndependentLegendPool } from './staff';
import { fansOf } from './fans';
import { archiveRetiredPlayer } from './retired-player-archive';

describe('retired player archive', () => {
  it('preserves completed and active career statistics independently of the active squad', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    s.today = '2027-06-01';
    const p = Object.values(s.players).find(p => p.clubId === s.userClubId && !p.loan && !p.preContract)!;
    const row = { country: 'eng', year: 2026, clubId: p.clubId, club: s.clubs[p.clubId].name, apps: 30, goals: 10, assists: 5, ratingSum: 210, cleanSheets: 0, potm: 2 };
    p.age = 36;
    p.independentCareer = [row];
    p.independentStats = { ongoing: { ...row, year: 2027, apps: 3 } };
    p.careerMilestones = [{metric:'apps',target:50,clubId:p.clubId,date:'2027-05-01',rewarded:true}];
    s.lineup = [p.id];
    expect(archiveRetiredPlayer(s, p.id)).toBe(true);
    expect(s.players[p.id]).toBeUndefined();
    expect(s.lineup).not.toContain(p.id);
    const archive = s.retiredPlayerArchive![p.id];
    expect(archive.retiredOn).toBe('2027-06-01');
    expect(archive.independentCareer.map(r => r.apps)).toEqual([30, 3]);
    expect(archive.careerMilestones).toEqual(p.careerMilestones);
    p.careerMilestones[0].target = 99;
    expect(archive.careerMilestones?.[0].target).toBe(50);
    row.apps = 99;
    expect(archive.independentCareer[0].apps).toBe(30);
    const loaded = JSON.parse(JSON.stringify(s)) as GameState;
    expect(loaded.retiredPlayerArchive![p.id]).toEqual(archive);
    expect(archiveRetiredPlayer(loaded, p.id)).toBe(false);
  });
  it('rejects missing players and outstanding pre-contract obligations without mutation', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const p = Object.values(s.players).find(p => p.clubId === s.userClubId)!;
    p.preContract = 'another-club';
    const before = JSON.stringify(s);
    expect(archiveRetiredPlayer(s, p.id)).toBe(false);
    expect(archiveRetiredPlayer(s, 'missing')).toBe(false);
    expect(JSON.stringify(s)).toBe(before);
  });
});

it('registers independent tributes and former-player staff availability exactly once',()=>{
  const s=newGame({seed:21,userClubId:'ash',managerName:'Test',currency:'EUR',experimentalIndependentRollover:true});
  s.today='2027-06-01';
  const p=Object.values(s.players).find(p=>p.clubId===s.userClubId && p.squad==='First team' && !p.loan && !p.preContract)!;
  p.age=36;p.attributes.Leadership=12;
  p.independentCareer=[{country:'eng',year:2026,clubId:p.clubId,club:s.clubs[p.clubId].name,apps:150,goals:20,assists:10,ratingSum:1050,cleanSheets:0,potm:5}];
  fansOf(s).mood=50;
  expect(archiveRetiredPlayer(s,p.id)).toBe(true);
  const a=s.retiredPlayerArchive![p.id];
  expect(a.postCareer?.kind).toBe('staff');
  expect(a.tributeClubIds).toContain(s.userClubId);
  expect(fansOf(s).mood).toBeGreaterThan(50);
  expect(s.inbox.filter(m=>m.playerId===p.id && m.subject==='Club pays tribute to retiring player')).toHaveLength(1);
  expect(archiveRetiredPlayer(s,p.id)).toBe(false);
  s.today='2028-06-02';refreshIndependentLegendPool(s);refreshIndependentLegendPool(s);
  expect(s.staffPool?.filter(m=>m.formerPlayerId===p.id)).toHaveLength(1);
});
it('registers independent former managers without creating another player or duplicate manager',()=>{
  const s=newGame({seed:21,userClubId:'ash',managerName:'Test',currency:'EUR',experimentalIndependentRollover:true});
  s.today='2027-06-01';const p=Object.values(s.players).find(p=>p.clubId===s.userClubId && !p.loan && !p.preContract)!;
  p.attributes.Leadership=18;p.age=37;
  p.independentCareer=[{country:'eng',year:2026,clubId:p.clubId,club:s.clubs[p.clubId].name,apps:300,goals:30,assists:20,ratingSum:2100,cleanSheets:0,potm:10}];
  expect(archiveRetiredPlayer(s,p.id)).toBe(true);
  expect(s.retiredPlayerArchive![p.id].postCareer?.kind).toBe('manager');
  expect(archiveRetiredPlayer(s,p.id)).toBe(false);
  expect(Object.values(s.managers!.all).filter(m=>m.formerPlayerId===p.id)).toHaveLength(1);
});

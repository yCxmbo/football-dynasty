import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import type { GameState } from './types';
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

import { expect, it } from 'vitest';
import { managerStance, managerSupport, progressManagerUnrest } from './manager-support';
import { swapTo } from './humans';
import type { GameState, Player } from './types';

function sample(): GameState {
  const players = Object.fromEntries(Array.from({ length: 10 }, (_,i) => [String(i), {
    id: String(i), clubId: 'club', squad: 'First team', age: 27,
    captain: i === 0, attributes: { Leadership: i === 1 ? 18 : 10 },
  } as unknown as Player]));
  players.other = { ...players['0'], id: 'other', clubId: 'away' };
  players.youth = { ...players['0'], id: 'youth', squad: 'U21' };
  return { players, userClubId: 'club', experimentalIndependentRollover: true,
    playerTrust: { other: { score: 0, updatedOn: '2026-08-01' }, youth: { score: 0, updatedOn: '2026-08-01' } }
  } as unknown as GameState;
}
function trust(s: GameState, ids: string[], score: number) {
  for (const id of ids) (s.playerTrust ??= {})[id] = { score, updatedOn: '2026-08-01' };
}
it('classifies trust and weights influential opposition only at the current first team', () => {
  const s = sample();
  expect([35,36,64,65].map(managerStance)).toEqual(['opposed','neutral','neutral','supportive']);
  expect(managerSupport(s).counts).toEqual({ supportive: 0, neutral: 10, opposed: 0 });
  trust(s,['0','1','2'],20);
  trust(s,['3','4'],80);
  const support = managerSupport(s);
  expect(support.counts).toEqual({ supportive: 2, neutral: 5, opposed: 3 });
  expect(support.oppositionShare).toBeCloseTo(6/13);
  expect(support.level).toBe('strained');
  trust(s,['5'],20);
  expect(managerSupport(s).level).toBe('crisis');
});

it('alerts after three consecutive days, does not repeat, and allows escalation', () => {
  let s = sample();
  trust(s,['0','1','2'],20);
  expect(progressManagerUnrest(s,'2026-08-01')).toBeUndefined();
  expect(progressManagerUnrest(s,'2026-08-02')).toBeUndefined();
  s = JSON.parse(JSON.stringify(s)) as GameState;
  expect(progressManagerUnrest(s,'2026-08-02')).toBeUndefined();
  expect(progressManagerUnrest(s,'2026-08-03')).toBe('strained');
  expect(progressManagerUnrest(s,'2026-08-04')).toBeUndefined();
  trust(s,['3'],20);
  expect(progressManagerUnrest(s,'2026-08-05')).toBeUndefined();
  expect(progressManagerUnrest(s,'2026-08-06')).toBeUndefined();
  expect(progressManagerUnrest(s,'2026-08-07')).toBe('crisis');
  expect(progressManagerUnrest(s,'2026-08-08')).toBeUndefined();
});

it('resets streaks on gaps and recovery, respects cooldown, and is disabled in standard careers', () => {
  const s = sample();
  trust(s,['0','1','2'],20);
  progressManagerUnrest(s,'2026-08-01');
  progressManagerUnrest(s,'2026-08-04');
  expect(progressManagerUnrest(s,'2026-08-05')).toBeUndefined();
  expect(progressManagerUnrest(s,'2026-08-06')).toBe('strained');
  trust(s,['0','1','2'],50);
  progressManagerUnrest(s,'2026-08-07');
  trust(s,['0','1','2'],20);
  progressManagerUnrest(s,'2026-08-08');
  progressManagerUnrest(s,'2026-08-09');
  expect(progressManagerUnrest(s,'2026-08-10')).toBeUndefined();
  progressManagerUnrest(s,'2026-08-18');
  progressManagerUnrest(s,'2026-08-19');
  expect(progressManagerUnrest(s,'2026-08-20')).toBe('strained');
  s.experimentalIndependentRollover = false;
  const before = JSON.stringify(s.managerUnrest);
  expect(progressManagerUnrest(s,'2026-08-21')).toBeUndefined();
  expect(JSON.stringify(s.managerUnrest)).toBe(before);
});

it('keeps unrest tracking isolated across hot-seat managers', () => {
  const s = sample();
  trust(s,['0','1','2'],20);
  progressManagerUnrest(s,'2026-08-01');
  s.managerName = 'A';
  s.hotSeat = { active: 0, done: [], humans: [{ clubId: 'club', managerName: 'A' }, { clubId: 'away', managerName: 'B', ctx: { userClubId: 'away', managerName: 'B' } }] };
  swapTo(s,1);
  expect(s.managerUnrest).toBeUndefined();
  progressManagerUnrest(s,'2026-08-01');
  expect(s.managerUnrest?.clubId).toBe('away');
  swapTo(s,0);
  expect(s.managerUnrest?.clubId).toBe('club');
  expect(s.managerUnrest?.streak).toBe(1);
});

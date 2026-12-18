import { expect, it } from 'vitest';
import { boardCrisisEscalated, crisisEffects, managerStance, managerSupport, progressManagerUnrest } from './manager-support';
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

it('weights authority by leadership and starts crisis penalties only after seven days', () => {
  const s = sample();
  expect(managerSupport(s).authority).toBe(50);
  trust(s,['0','1','2','3'],20);
  const expected = (7*20 + 6*50)/13;
  expect(managerSupport(s).authority).toBeCloseTo(expected);
  for (let day = 1; day <= 6; day++) progressManagerUnrest(s,`2026-08-0${day}`);
  expect(crisisEffects(s)).toEqual({ days:6, matchFactor:1, moralePressure:0, boardPenalty:0 });
  progressManagerUnrest(s,'2026-08-07');
  expect(crisisEffects(s)).toEqual({ days:7, matchFactor:0.99, moralePressure:-0.05, boardPenalty:0 });
});

it('escalates the board once after fourteen days and immediately removes penalties on recovery', () => {
  let s = sample();
  trust(s,['0','1','2','3'],20);
  for (let day = 1; day <= 13; day++) progressManagerUnrest(s,`2026-08-${String(day).padStart(2,'0')}`);
  s = JSON.parse(JSON.stringify(s)) as GameState;
  const previous = s.managerUnrest;
  progressManagerUnrest(s,'2026-08-14');
  expect(boardCrisisEscalated(previous,s.managerUnrest)).toBe(true);
  expect(crisisEffects(s)).toEqual({ days:14, matchFactor:0.98, moralePressure:-0.10, boardPenalty:8 });
  const same = s.managerUnrest;
  progressManagerUnrest(s,'2026-08-14');
  expect(boardCrisisEscalated(same,s.managerUnrest)).toBe(false);
  progressManagerUnrest(s,'2026-08-15');
  expect(boardCrisisEscalated(same,s.managerUnrest)).toBe(false);
  trust(s,['0','1','2','3'],50);
  expect(crisisEffects(s)).toEqual({ days:0, matchFactor:1, moralePressure:0, boardPenalty:0 });
});

it('does not penalize stale unrest, other clubs, or standard careers', () => {
  const s = sample();
  trust(s,['0','1','2','3'],20);
  s.managerUnrest = { clubId:'away', date:'2026-08-14', level:'crisis', streak:14, notifiedLevel:'crisis' };
  expect(crisisEffects(s).matchFactor).toBe(1);
  s.managerUnrest.clubId = 'club';
  s.experimentalIndependentRollover = false;
  expect(crisisEffects(s).boardPenalty).toBe(0);
  s.experimentalIndependentRollover = true;
  progressManagerUnrest(s,'2026-08-16');
  expect(crisisEffects(s).days).toBe(1);
  expect(crisisEffects(s).boardPenalty).toBe(0);
});

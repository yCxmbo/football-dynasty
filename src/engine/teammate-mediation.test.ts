import { expect, it } from 'vitest';
import { mediateTeammates, mediationCooldown } from './teammate-mediation';
import { progressTeammateBonds, teammateBond, teammateConflict } from './dressing-room-influence';
import type { GameState, Player } from './types';

function sample(): GameState {
  const make = (id: string) => ({
    id, clubId: 'club', squad: 'First team', age: 25, morale: 'ok', injuredFor: 0, pos: 'ST', ability: 70,
    hidden: { ambition: 18, professionalism: 15 }, dailyDissatisfaction: { score: 80, date: '2026-08-01' },
  } as Player);
  return { experimentalIndependentRollover: true, today: '2026-08-01', userClubId: 'club', players: { a: make('a'), b: make('b'), c: make('c') } } as unknown as GameState;
}

it('strengthens mutual bonds, lowers conflict and retains other relationships and concerns', () => {
  const g = sample(), {a,b} = g.players;
  a.teammateBonds = { clubId: 'club', date: '2026-07-31', scores: { c: 42 } };
  const before = teammateConflict(a,b);
  expect(mediateTeammates(g,'a','b')).toBe(true);
  expect(teammateBond(a,b)).toBeGreaterThan(0.12);
  expect(teammateBond(a,b)).toBe(teammateBond(b,a));
  expect(teammateConflict(a,b)).toBeLessThan(before);
  expect(a.teammateBonds.scores.c).toBe(42);
  expect(a.dailyDissatisfaction?.score).toBe(80);
  expect(g.lastMediation?.before).toBe(before);
  expect(g.lastMediation?.after).toBe(teammateConflict(a,b));
  expect(a.teammateBonds.date).toBe('2026-07-31');
  progressTeammateBonds([a,b], '2026-08-01', 2026);
  expect(a.teammateBonds.date).toBe('2026-08-01');
});

it('persists the shared cooldown through serialization, including reversed or different pairs', () => {
  let g = sample();
  expect(mediateTeammates(g,'a','b')).toBe(true);
  g = JSON.parse(JSON.stringify(g));
  expect(mediationCooldown(g)).toBe(7);
  const snapshot = JSON.stringify(g);
  expect(mediateTeammates(g,'b','a')).toBe(false);
  expect(mediateTeammates(g,'a','c')).toBe(false);
  expect(JSON.stringify(g)).toBe(snapshot);
  g.today = '2026-08-07';
  expect(mediationCooldown(g)).toBe(1);
  g.today = '2026-08-08';
  expect(mediationCooldown(g)).toBe(0);
  expect(mediateTeammates(g,'a','c')).toBe(true);
});

it('rejects stale, ineligible and non-conflicting pairs without changing the save', () => {
  const g = sample();
  expect(mediateTeammates(g,'a','a')).toBe(false);
  expect(mediateTeammates(g,'a','missing')).toBe(false);
  g.players.b.clubId = 'other';
  expect(mediateTeammates(g,'a','b')).toBe(false);
  g.players.b.clubId = 'club';
  g.players.b.ability = 90;
  expect(mediateTeammates(g,'a','b')).toBe(false);
  g.players.b.ability = 70;
  g.experimentalIndependentRollover = false;
  expect(mediateTeammates(g,'a','b')).toBe(false);
  expect(g.lastMediation).toBeUndefined();
  expect(g.players.a.teammateBonds).toBeUndefined();
});

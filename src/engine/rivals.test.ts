import { describe, expect, it } from 'vitest';
import { realWorld } from '../data/real';
import { newGame } from './game';
import { managerOf } from './managers';
import { answerPress, preMatchConference } from './press';
import { afterRivalMatch, rivalAt, rivalEdge, rivalsOf } from './rivals';
import type { Fixture } from './types';

const game = () => newGame({ seed: 21, userClubId: 'eng-arsenal', managerName: 'T', currency: 'EUR', world: realWorld(), source: 'real' });
const vs = (s: ReturnType<typeof game>, opp: string, id = 'rv-1'): Fixture => {
  const f: Fixture = { id, matchday: 99, date: '2026-02-01', homeId: s.userClubId, awayId: opp, comp: s.clubs[s.userClubId].league!, round: 'Matchday 20' };
  s.fixtures.push(f);
  return f;
};

describe('rival managers', () => {
  it('up to three rivals: derby rivals first, then clubs close in the league', () => {
    const s = game();
    const r = rivalsOf(s)!;
    expect(r.list.length).toBeGreaterThan(0);
    expect(r.list.length).toBeLessThanOrEqual(3);
    const derbyClubs = (s.world.rivalries ?? []).filter((x) => x.a === s.userClubId || x.b === s.userClubId).map((x) => (x.a === s.userClubId ? x.b : x.a));
    if (derbyClubs.length) expect(r.list[0].reason).toBe('derby');
    for (const x of r.list) expect(x.grudge).toBeGreaterThanOrEqual(25);
  });

  it('the press ask about a rival; provoking him raises the grudge and fires up his side, within 1%', () => {
    const s = game();
    const rival = rivalsOf(s)!.list[0];
    const club = Object.keys(s.clubs).find((id) => managerOf(s, id)?.id === rival.mgrId)!;
    const f = vs(s, club);
    s.press = preMatchConference(s, f, undefined, 50);
    const qi = s.press.questions.findIndex((q) => q.id === 'rival');
    expect(qi).toBeGreaterThanOrEqual(0);
    const before = rival.grudge;
    answerPress(s, qi, 2);
    expect(rivalAt(s, club)!.grudge).toBe(Math.min(100, before + 12));
    const e = rivalEdge(s, f, club);
    expect(e).toBeGreaterThan(1);
    expect(e).toBeLessThanOrEqual(1.01);
    expect(rivalEdge(s, f, s.userClubId)).toBe(1);
  });

  it('a heavy defeat to a rival raises the grudge, adds to the record, and a bitter one shows at full time', () => {
    const s = game();
    const rival = rivalsOf(s)!.list[0];
    const club = Object.keys(s.clubs).find((id) => managerOf(s, id)?.id === rival.mgrId)!;
    rival.grudge = 58;
    const f = vs(s, club, 'rv-2');
    f.result = { score: [0, 4], events: [], stats: {} as never, ratings: { home: [], away: [] } };
    const out = afterRivalMatch(s, f)!;
    expect(out.subject.length).toBeGreaterThan(0);
    expect(rivalAt(s, club)!.l).toBe(1);
    expect(rivalAt(s, club)!.grudge).toBeGreaterThanOrEqual(68);
    expect(out.touchline).toBeTruthy();
  });

  it('a new club brings new rivals', () => {
    const s = game();
    rivalsOf(s);
    s.userClubId = 'esp-realmadrid' in s.clubs ? 'esp-realmadrid' : Object.keys(s.clubs).find((id) => s.clubs[id].league === 'esp1')!;
    expect(rivalsOf(s)!.clubId).toBe(s.userClubId);
  });
});

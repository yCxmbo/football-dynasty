import { describe, expect, it } from 'vitest';
import type { GameState } from './types';
import { archiveContinentalCompetition, snapshotContinentalCompetition } from './continental-archive';
import { markContinentalCompletion } from './continental-lifecycle';

function setup() {
  const result = { score: [2, 1] };
  return {
    year: 2026, matchday: 3, userClubId: 'a',
    comps: { c: { id: 'c', kind: 'continental' } },
    clubs: { a: { name: 'A' }, b: { name: 'B' } },
    calendar: [
      { index: 1, date: '2029-03-01', entries: [{ comp: 'c', round: 'Group 1' }] },
      { index: 2, date: '2029-06-01', entries: [{ comp: 'c', round: 'Final' }] },
    ],
    fixtures: [
      { id: 'g', comp: 'c', round: 'Group 1', matchday: 1, date: '2029-03-01', homeId: 'a', awayId: 'b', group: 0, result },
      { id: 'f', comp: 'c', round: 'Final', matchday: 2, date: '2029-06-01', homeId: 'b', awayId: 'a', result: { score: [1, 1], pens: [3, 4], winnerId: 'a' } },
    ],
    cups: { c: { round: 1, alive: ['a'], exits: { a: 'Winners', b: 'Final' }, winner: 'a', runnerUp: 'b' } },
    groups: { c: [['a', 'b']] }, qualified: { c: ['a', 'b'] },
    independentContinentalSeasons: { c: { year: 2029, qualification: { sourceYears: { x: 2028 }, entrants: ['a', 'b'] } } },
  } as unknown as GameState;
}

describe('continental competition archives', () => {
  it('preserves group tables, final penalties and qualification independently of active state', () => {
    const s = setup();
    expect(archiveContinentalCompetition(s, 'c')).toBe(false);
    expect(markContinentalCompletion(s, 'c')).toBe(true);
    expect(archiveContinentalCompetition(s, 'c')).toBe(true);
    const archive = s.continentalCompetitionArchive!.c[2029];
    expect(archive.standings[0].map(r => [r.clubId, r.pts, r.p])).toEqual([['a', 3, 1], ['b', 0, 1]]);
    expect(archive.matches[1].pens).toEqual([3, 4]);
    expect(archive.state.winner).toBe('a');
    expect(archive.qualification?.sourceYears).toEqual({ x: 2028 });
    s.fixtures[0].result!.score[0] = 9;
    s.groups.c[0].pop();
    s.cups.c.winner = 'b';
    expect(archive.matches[0].score).toEqual([2, 1]);
    expect(archive.groups[0]).toEqual(['a', 'b']);
    expect(archive.state.winner).toBe('a');
    expect(archiveContinentalCompetition(s, 'c')).toBe(false);
    expect(JSON.parse(JSON.stringify(s)).continentalCompetitionArchive.c[2029]).toEqual(archive);
  });
  it('rejects incomplete seasons and inconsistent fields without writing an archive', () => {
    const s = setup();
    s.matchday = 2;
    expect(snapshotContinentalCompetition(s, 'c')).toBeUndefined();
    s.matchday = 3;
    s.qualified.c = ['a'];
    expect(snapshotContinentalCompetition(s, 'c')).toBeUndefined();
    expect(s.continentalCompetitionArchive).toBeUndefined();
  });
});

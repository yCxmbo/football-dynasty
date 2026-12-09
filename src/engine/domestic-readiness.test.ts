import { describe, expect, it } from 'vitest';
import { domesticSeasonReadiness } from './domestic-progress';
import type { GameState, Fixture } from './types';

const state = () => ({
  comps: {
    league: { id: 'league', kind: 'league' },
    title: { id: 'title', kind: 'title', leagueId: 'league' },
    promotion: { id: 'promotion', kind: 'playoff', leagueId: 'league' },
    other: { id: 'other', kind: 'playoff', leagueId: 'other-league' },
    cup: { id: 'cup', kind: 'cup' },
  },
  calendar: [{ index: 1, entries: [{ comp: 'league' }] }],
  fixtures: [{ comp: 'league', matchday: 1, result: {} }],
  cups: {},
}) as unknown as Pick<GameState, 'calendar' | 'fixtures' | 'comps' | 'cups'>;

const finish = (s: ReturnType<typeof state>, id: string) => {
  s.cups[id] = { round: 3, alive: [], exits: {}, winner: 'club' };
};

describe('domestic season readiness', () => {
  it('waits for both associated playoffs, including ungenerated ones', () => {
    const s = state();
    expect(domesticSeasonReadiness(s, 'league')).toEqual({
      regularSeasonComplete: true, pendingPlayoffs: ['promotion', 'title'], ready: false,
    });
    finish(s, 'title');
    expect(domesticSeasonReadiness(s, 'league').pendingPlayoffs).toEqual(['promotion']);
  });
  it('ignores unrelated playoffs and cups', () => {
    const s = state();
    finish(s, 'title');
    finish(s, 'promotion');
    expect(domesticSeasonReadiness(s, 'league').ready).toBe(true);
  });
  it('does not finalize with unplayed league or playoff fixtures', () => {
    const s = state();
    finish(s, 'title');
    finish(s, 'promotion');
    s.fixtures.push({ comp: 'title', matchday: 2 } as Fixture);
    expect(domesticSeasonReadiness(s, 'league').ready).toBe(false);
    s.fixtures.pop();
    delete s.fixtures[0].result;
    expect(domesticSeasonReadiness(s, 'league').ready).toBe(false);
  });
});

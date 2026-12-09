import { describe, expect, it } from 'vitest';
import { domesticProgress } from './domestic-progress';
import type { GameState, Fixture } from './types';

const fixture = (comp: string, matchday: number, played: boolean) =>
  ({ comp, matchday, ...(played ? { result: {} } : {}) }) as Fixture;
const state = () => ({
  comps: { a: { kind: 'league' }, b: { kind: 'league' }, cup: { kind: 'cup' } },
  calendar: [
    { index: 1, entries: [{ comp: 'a' }, { comp: 'b' }] },
    { index: 2, entries: [{ comp: 'a' }] },
    { index: 3, entries: [{ comp: 'cup' }] },
  ],
  fixtures: [fixture('a', 1, true), fixture('b', 1, true), fixture('cup', 3, false)],
}) as unknown as Pick<GameState, 'calendar' | 'fixtures' | 'comps'>;

describe('domestic league progress', () => {
  it('does not mark ungenerated future rounds complete', () => {
    expect(domesticProgress(state(), 'a')).toEqual({
      scheduledRounds: 2, completedRounds: 1, remainingFixtures: 0, complete: false,
    });
  });
  it('recognizes completion independently of other leagues and cups', () => {
    expect(domesticProgress(state(), 'b').complete).toBe(true);
  });
  it('requires every fixture in the round to finish', () => {
    const s = state();
    s.fixtures.push(fixture('a', 2, true), fixture('a', 2, false));
    expect(domesticProgress(s, 'a')).toMatchObject({ completedRounds: 1, remainingFixtures: 1, complete: false });
    s.fixtures.pop();
    expect(domesticProgress(s, 'a').complete).toBe(true);
  });
  it('rejects non-league competitions', () => {
    expect(() => domesticProgress(state(), 'cup')).toThrow(RangeError);
  });
});

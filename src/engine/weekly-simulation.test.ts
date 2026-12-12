import { describe, expect, it } from 'vitest';
import { claimWeeklySimulation } from './weekly-simulation';
import type { GameState } from './types';

type State = Pick<GameState, 'year' | 'weeklySimulation'>;
describe('weekly simulation guard', () => {
  it('claims each chronological week only once', () => {
    const s: State = { year: 2026 };
    expect(claimWeeklySimulation(s, 1)).toBe(true);
    expect(claimWeeklySimulation(s, 1)).toBe(false);
    expect(claimWeeklySimulation(s, 2)).toBe(true);
    expect(claimWeeklySimulation(s, 1)).toBe(false);
  });
  it('preserves the marker after serialization', () => {
    const s: State = { year: 2026 };
    claimWeeklySimulation(s, 4);
    expect(claimWeeklySimulation(JSON.parse(JSON.stringify(s)) as State, 4)).toBe(false);
  });
  it('allows a new season to start at week one', () => {
    const s: State = { year: 2026 };
    claimWeeklySimulation(s, 38);
    s.year++;
    expect(claimWeeklySimulation(s, 1)).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import { resolveRoundConflicts } from './round-conflict-resolution';
import { fixtureConflicts } from './fixture-conflict-audit';
import { newGame } from './game';
import type { GameState } from './types';

describe('automatic round conflict resolution', () => {
  it('preserves the cup and postpones a conflicting league round', () => {
    const s = {
      matchday: 1,
      comps: { l: { kind: 'league' }, other: { kind: 'league' }, cup: { kind: 'cup' } },
      calendar: [
        { index: 1, date: '2026-08-01', week: 1, entries: [] },
        { index: 2, date: '2026-08-08', week: 2, entries: [{ comp: 'l', round: 'Matchday 1' }, { comp: 'other', round: 'Matchday 1' }, { comp: 'cup', round: 'Final' }] },
        { index: 3, date: '2026-08-12', week: 2, entries: [{ comp: 'other', round: 'Matchday 2' }] },
      ],
      fixtures: [
        { id: 'l', comp: 'l', round: 'Matchday 1', date: '2026-08-08', matchday: 2, homeId: 'a', awayId: 'b' },
        { id: 'c', comp: 'cup', round: 'Final', date: '2026-08-08', matchday: 2, homeId: 'a', awayId: 'c' },
      ],
    } as unknown as GameState;
    // The cup pairing is generated after the original calendar is established.
    const drawn = s.fixtures.pop()!;
    expect(resolveRoundConflicts(s)).toBe(0);
    s.fixtures.push(drawn);
    expect(resolveRoundConflicts(s)).toBe(1);
    expect(s.fixtures[0].date).toBe('2026-08-12');
    expect(s.fixtures[1].date).toBe('2026-08-08');
    expect(fixtureConflicts(s.fixtures)).toEqual([]);
    expect(resolveRoundConflicts(s)).toBe(0);
  });
  it('preserves calendar references in a generated career', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    for (const f of s.fixtures) {
      const slot = s.calendar[f.matchday - 1];
      expect(slot.date).toBe(f.date);
      expect(slot.entries.some(e => e.comp === f.comp && e.round === f.round)).toBe(true);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { setupPlayoffs } from './competitions';

describe('league-specific playoff setup', () => {
  it('draws only the requested league and preserves its existing draw', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const playoffs = Object.values(s.comps).filter(c => c.kind === 'playoff');
    expect(playoffs.length).toBeGreaterThan(0);
    const selected = playoffs[0];
    setupPlayoffs(s, selected.leagueId!);
    expect(s.cups[selected.id]).toBeDefined();
    expect(s.fixtures.filter(f => f.comp === selected.id)).toHaveLength(2);
    for (const other of playoffs.filter(c => c.leagueId !== selected.leagueId)) {
      expect(s.cups[other.id]).toBeUndefined();
    }
    const count = s.fixtures.length;
    const draw = s.cups[selected.id];
    setupPlayoffs(s, selected.leagueId!);
    expect(s.fixtures.length).toBe(count);
    expect(s.cups[selected.id]).toBe(draw);
  });
});

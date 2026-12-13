import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { roundsOf, slotFor } from './competitions';

describe('league-relative playoff scheduling', () => {
  it('schedules domestic knockout rounds after their qualifying league round', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const comps = Object.values(s.comps).filter(c => c.kind === 'playoff' || c.kind === 'title');
    expect(comps.length).toBeGreaterThan(0);
    for (const c of comps) {
      const league = c.leagueId!;
      const rounds = roundsOf(s, league);
      const anchor = slotFor(s, league, `Matchday ${c.id.startsWith('tpa-') ? rounds / 2 : rounds}`)!;
      let previous = Date.parse(anchor.date);
      for (const round of c.rounds!) {
        const slot = slotFor(s, c.id, round)!;
        expect(slot).toBeDefined();
        const next = Date.parse(slot.date);
        expect((next - previous) / 86400000).toBeGreaterThanOrEqual(3);
        previous = next;
      }
    }
  });
});

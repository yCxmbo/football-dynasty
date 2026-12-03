import { describe, expect, it } from 'vitest';
import { newGame, playMatchday, seasonOver, startNewSeason } from './game';
import { economySnapshot } from './economy-benchmark';

describe('multi-season economy benchmark', () => {
  it('reports three completed seasons and preserves basic financial invariants', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    // Keep career accounting active; only bypass the dismissal stop in this test harness.
    const initialYear = s.year;
    const snapshots = [economySnapshot(s)];
    for (let season = 0; season < 3; season++) {
      let steps = 0;
      while (!seasonOver(s) && steps < 500) {
        // Rollover and mid-season verdicts can recreate or mark career as sacked.
        if (s.career?.sacked) s.career.sacked = false;
        const before = s.matchday;
        playMatchday(s); steps++;
        expect(s.matchday, `Simulation stalled in year ${s.year}, matchday ${before}`).toBeGreaterThan(before);
      }
      expect(seasonOver(s)).toBe(true);
      startNewSeason(s);
      expect(s.year).toBe(initialYear + season + 1);
      const snapshot = economySnapshot(s);
      snapshots.push(snapshot);
      for (const c of Object.values(s.clubs).filter(c => !!c.league)) {
        expect(Number.isFinite(c.balance)).toBe(true);
        expect(Number.isFinite(c.transferBudget)).toBe(true);
        expect(c.transferBudget).toBeGreaterThanOrEqual(0);
        expect(Number.isFinite(c.wageBudget)).toBe(true);
        expect(c.wageBudget).toBeGreaterThanOrEqual(0);
      }
      expect(snapshot.clubs).toBe(snapshots[0].clubs);
      expect(snapshot.totalOverdraft).toBeGreaterThanOrEqual(0);
      expect(snapshot.indebtedClubs).toBeLessThanOrEqual(snapshot.clubs);
      expect(Object.values(snapshot.byDivision).reduce((sum, group) => sum + group.clubs, 0)).toBe(snapshot.clubs);
      expect(Number.isFinite(snapshot.annualPayroll)).toBe(true);
      expect(snapshot.outstandingInstallments).toBeGreaterThanOrEqual(0);
    }
    console.log('ECONOMY_BENCHMARK', JSON.stringify(snapshots));
  }, 120_000);
});

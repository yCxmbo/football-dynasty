import { describe, expect, it } from 'vitest';
import { newGame, firstTeam } from './game';
import { clubValuation, recordValuations } from './valuation';

describe('club valuation', () => {
  it('records immutable opening snapshots once per season, with no historical backfill', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = s.clubs.ash;
    const v = clubValuation(s,c.id);
    expect(c.valuationHistory).toEqual([{year:s.year,enterprise:v.enterprise,equity:v.equity}]);
    const old = {...c.valuationHistory![0]};
    c.balance += 10_000_000;
    recordValuations(s);
    expect(c.valuationHistory).toEqual([old]);
    s.year++;
    recordValuations(s);
    expect(c.valuationHistory).toHaveLength(2);
    expect(c.valuationHistory![0]).toEqual(old);
    expect(c.valuationHistory![1].equity).toBe(clubValuation(s,c.id).equity);
    delete c.valuationHistory;
    s.year++;
    recordValuations(s);
    expect(c.valuationHistory).toHaveLength(1);
    expect(c.valuationHistory![0].year).toBe(s.year);
  });
  it('reconciles enterprise value and equity, without counting owner funding as club cash', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = s.clubs.ash;
    const before = clubValuation(s,c.id);
    expect(before.enterprise).toBe(before.franchise + Math.round(before.squadValue * 0.5) + before.infrastructure);
    expect(before.equity).toBe(Math.max(0,before.enterprise + before.cash + before.receivables - before.debt - before.payables));
    c.ownership = { kind: 'investment', available: 50_000_000, contributed: 0 };
    expect(clubValuation(s,c.id)).toEqual(before);
    c.balance += 5_000_000;
    expect(clubValuation(s,c.id).netAssets).toBe(before.netAssets + 5_000_000);
    c.inheritedDebt = { opening: 10_000_000, remaining: 10_000_000, annualRate: 0.04, annualPrincipal: 1_000_000 };
    expect(clubValuation(s,c.id).netAssets).toBe(before.netAssets - 5_000_000);
    c.inheritedDebt.remaining = before.enterprise + Math.abs(c.balance) + 100_000_000;
    expect(clubValuation(s,c.id).equity).toBe(0);
    expect(clubValuation(s,c.id).netAssets).toBeLessThan(0);
  });
  it('adjusts for player values and unsettled transfer commitments', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = s.clubs.ash, p = firstTeam(s,c.id).find(p=>!p.loan)!;
    const before = clubValuation(s,c.id);
    p.value += 4_000_000;
    expect(clubValuation(s,c.id).enterprise).toBe(before.enterprise + 2_000_000);
    const rival = Object.values(s.clubs).find(c=>c.id !== s.userClubId)!;
    s.installments.push({ clubId:c.id, toClubId:rival.id, remaining:3_000_000, perMatchday:100_000 });
    s.installments.push({ clubId:rival.id, toClubId:c.id, remaining:1_000_000, perMatchday:100_000 });
    const after = clubValuation(s,c.id);
    expect(after.payables).toBe(before.payables + 3_000_000);
    expect(after.receivables).toBe(before.receivables + 1_000_000);
    expect(after.netAssets).toBe(before.netAssets);
  });
});

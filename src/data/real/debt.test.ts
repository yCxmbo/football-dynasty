import { describe, expect, it } from 'vitest';
import { REPORTED_DEBT, reportedDebtFor } from './debt';
import { realWorld } from './index';

describe('real-world debt disclosures', () => {
  it('maps disclosures to existing real-world clubs and preserves their scope', () => {
    const ids = new Set(realWorld().clubs.map(c => c.id));
    for (const [id, entries] of Object.entries(REPORTED_DEBT)) {
      expect(ids.has(id), id).toBe(true);
      for (const entry of entries ?? []) {
        expect(entry.amount).toBeGreaterThanOrEqual(0);
        expect(entry.source).toMatch(/^https:\/\//);
        expect(entry.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
    expect(reportedDebtFor('esp-realmadrid', 'real')).toHaveLength(2);
    expect(reportedDebtFor('eng-manutd', 'real')?.[0].amount).toBe(689_000_000);
  });
  it('includes additional German, Italian and Portuguese disclosures', () => {
    expect(reportedDebtFor('ger-dortmund', 'real')?.[0].amount).toBe(28_489_000);
    expect(reportedDebtFor('ita-inter', 'real')?.[0].amount).toBe(350_000_000);
    expect(reportedDebtFor('por-porto', 'real')?.[0].amount).toBe(248_300_000);
    expect(reportedDebtFor('por-benfica', 'real')?.[0].amount).toBe(184_900_000);
  });
  it('does not invent debt for unknown clubs or other world types', () => {
    expect(reportedDebtFor('ash', 'real')).toBeUndefined();
    expect(reportedDebtFor('eng-manutd', 'builtin')).toBeUndefined();
    expect(reportedDebtFor('eng-manutd', 'import')).toBeUndefined();
  });
});

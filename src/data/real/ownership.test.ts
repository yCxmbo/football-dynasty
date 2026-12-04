import { describe, expect, it } from 'vitest';
import { realWorld } from './index';
import { REPORTED_OWNERSHIP, reportedOwnershipFor } from './ownership';
import { newGame } from '../../engine/game';
import { takeoverClub } from '../../engine/vision';
import { createRng } from '../../engine/rng';

describe('reported starting-world ownership', () => {
  it('maps all sourced entries to existing real-world clubs', () => {
    const world = realWorld();
    for (const [id, report] of Object.entries(REPORTED_OWNERSHIP)) {
      expect(world.clubs.find(c => c.id === id)?.ownershipKind).toBe(report!.kind);
      expect(report!.source).toMatch(/^https:\/\//);
      expect(reportedOwnershipFor(id, 'builtin')).toBeUndefined();
    }
    expect(reportedOwnershipFor('unknown', 'real')).toBeUndefined();
  });
  it('protects member-controlled clubs without changing opening cash', () => {
    const s = newGame({ seed: 21, userClubId: 'esp-barcelona', managerName: 'T', currency: 'EUR', world: realWorld(), source: 'real' });
    const c = s.clubs[s.userClubId], cash = c.balance;
    expect(c.ownership?.kind).toBe('member');
    expect(takeoverClub(s, c.id, createRng(1), 'ambitious')).toBeNull();
    expect(c.balance).toBe(cash);
  });
});

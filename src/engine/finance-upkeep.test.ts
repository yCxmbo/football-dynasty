import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { financeWeek, staffPerWeek, sponsorshipPerWeek, merchandisePerWeek, wageBillOf } from './finance';
import { upkeepPerWeek } from './facilities';
import { leagueDef, roundsOf } from './competitions';

describe('AI operating expenses', () => {
  it('charges training and youth facility upkeep alongside staff and player wages', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = s.clubs.bla;
    const league = leagueDef(s, c.league!)!;
    const weeks = 52 / roundsOf(s, league.id);
    // Isolate recurring costs from home gate and televised match bonuses.
    for (const f of s.fixtures) if (f.comp === league.id && f.matchday === s.matchday) delete f.tv;
    c.facilities = { training: 4, youth: 3 };
    const before = c.balance;
    const upkeep = upkeepPerWeek(s, c.id);
    const income = league.tv + Math.round(sponsorshipPerWeek(c) * weeks) + Math.round(merchandisePerWeek(c) * weeks);
    const wages = Math.round(wageBillOf(s, c.id) * weeks);
    const staffAndUpkeep = Math.round((staffPerWeek(c) + upkeep) * weeks);
    financeWeek(s, new Set([league.id]), new Set(), {});
    expect(upkeep).toBeGreaterThan(0);
    expect(c.balance).toBe(before + income - wages - staffAndUpkeep);
  });
});

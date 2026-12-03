import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { financeWeek, staffPerWeek, sponsorshipPerWeek, merchandisePerWeek, wageBillOf, stadiumUpkeepPerWeek, matchdayOperatingCost, cupGate, ticketPrice } from './finance';
import { upkeepPerWeek, fanBase } from './facilities';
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
    expect(c.balance).toBe(before + income - wages - staffAndUpkeep - Math.round(stadiumUpkeepPerWeek(c) * weeks));
  });
});

describe('stadium operating costs', () => {
  it('scales recurring upkeep by capacity and event costs by actual attendance', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = s.clubs.bla;
    c.capacity = 40000;
    expect(stadiumUpkeepPerWeek(c)).toBe(30000);
    expect(matchdayOperatingCost(25000)).toBe(100000);
    expect(matchdayOperatingCost(0)).toBe(0);
  });
  it('limits AI cup attendance to fan demand and deducts event expenses', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = s.clubs.bla;
    c.capacity = 95000; c.reputation = 30;
    const f = s.fixtures.find(f => f.comp === c.league)!;
    const crowd = Math.round(Math.min(c.capacity, fanBase(c)) * 0.85);
    const before = c.balance;
    cupGate(s, { ...f, homeId: c.id, awayId: 'ash', neutral: false });
    expect(c.balance - before).toBe(crowd * ticketPrice(c) - matchdayOperatingCost(crowd));
  });
});

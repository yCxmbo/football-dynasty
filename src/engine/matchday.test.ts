import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { finishBuilding, newGroundCost, newGroundVerdict, startNewGround } from './facilities';
import { newGame, playMatchday } from './game';
import { atmosphereLift, demand, expectedGate, nextHomeGame, priceFor, setMatchPrice } from './matchday';
import type { Fixture } from './types';

const game = (seed = 3) => {
  const w = builtinWorld();
  return newGame({ seed, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
};

describe('stadium matchday', () => {
  it('demand rises for a bigger opponent; cheap tickets fill more, dear ones earn more per head', () => {
    const s = game();
    const us = s.userClubId;
    const others = Object.values(s.clubs).filter((c) => c.league === s.clubs[us].league && c.id !== us).sort((a, b) => a.reputation - b.reputation);
    const fx = (away: string): Fixture => ({ id: `t-${away}`, matchday: 99, date: '2026-01-01', homeId: us, awayId: away, comp: s.clubs[us].league!, round: 'Matchday 9' });
    expect(demand(s, fx(others[others.length - 1].id))).toBeGreaterThan(demand(s, fx(others[0].id)));
    s.clubs[us].capacity = 200_000; // room for everyone: the price decides the crowd
    const f = fx(others[3].id);
    const cheap = expectedGate(s, f, 'low'), normal = expectedGate(s, f, 'normal'), dear = expectedGate(s, f, 'high');
    expect(cheap.crowd).toBeGreaterThan(normal.crowd);
    expect(dear.crowd).toBeLessThan(normal.crowd);
    expect(dear.income / dear.crowd).toBeGreaterThan(normal.income / normal.crowd);
  });

  it('premium prices only sell out when demand is far above the seats', () => {
    const s = game();
    const f = nextHomeGame(s)!;
    s.clubs[s.userClubId].capacity = 200_000;
    expect(expectedGate(s, f, 'premium').crowd).toBeLessThan(expectedGate(s, f, 'normal').crowd);
    s.clubs[s.userClubId].capacity = Math.round(demand(s, f) / 2);
    const g = expectedGate(s, f, 'premium');
    expect(g.crowd).toBe(g.capacity);
  });

  it('a price set for one game applies to it, the gate is kept on the fixture, and the lift stays small', () => {
    const s = game(4);
    const f = nextHomeGame(s)!;
    setMatchPrice(s, f.id, 'high');
    expect(priceFor(s, f.id)).toBe('high');
    const lift = atmosphereLift(s, f);
    expect(lift).toBeGreaterThanOrEqual(0.995);
    expect(lift).toBeLessThanOrEqual(1.01);
    for (let i = 0; i < 60 && !f.result; i++) playMatchday(s);
    expect(f.result).toBeTruthy();
    if (f.comp === s.clubs[s.userClubId].league || !f.neutral) {
      expect(f.gate?.crowd).toBeGreaterThan(0);
      expect(f.gate!.crowd).toBeLessThanOrEqual(f.gate!.capacity);
      expect(s.matchPricing?.[f.id]).toBeUndefined();
    }
  });

  it('a new ground needs the board, is paid in thirds, and opens after three seasons', () => {
    const s = game(5);
    const c = s.clubs[s.userClubId];
    const seats = Math.min(90_000, Math.max(40_000, c.capacity + 10_000));
    s.career!.trust = 40;
    expect(newGroundVerdict(s, seats)).toMatch(/trust/);
    s.career!.trust = 70;
    c.balance = newGroundCost(c, seats) * 2;
    const before = c.balance;
    expect(startNewGround(s, seats, 'Riverside Park')).toBeNull();
    expect(before - c.balance).toBe(Math.round(newGroundCost(c, seats) / 3));
    for (let y = 1; y <= 2; y++) { s.year++; expect(finishBuilding(s)).toMatch(/done/); expect(c.capacity).not.toBe(seats); }
    s.year++;
    expect(finishBuilding(s)).toMatch(/opens/);
    expect(c.capacity).toBe(seats);
    expect(c.stadium).toBe('Riverside Park');
    expect(before - c.balance).toBeGreaterThanOrEqual(newGroundCost(c, seats) - 2);
  });
});

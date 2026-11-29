import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { adjustRelationship, agencies, agentOf, agentPriceFactor, relationship } from './agents';
import { agentDemand } from './deals';
import { newGame } from './game';
import { askingPrice, completeTransfer, expectedRole, wageDemand } from './transfers';
import { FREE_AGENT } from './types';

const game = (seed = 9) => {
  const w = builtinWorld();
  return newGame({ seed, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
};

describe('player agents', () => {
  it('a few dozen agencies with distinct names; every player has one, fixed for the game', () => {
    const s = game();
    const a = agencies(s);
    expect(a.length).toBeGreaterThanOrEqual(20);
    expect(new Set(a.map((x) => x.name)).size).toBe(a.length);
    const p = Object.values(s.players)[0];
    expect(agentOf(s, p)).toBe(agentOf(s, p));
    // old saves: no relationships stored yet means neutral
    expect(relationship(s, a[0].id)).toBe(50);
  });

  it('a bad relationship costs you on wages and agent fees; style moves asking prices', () => {
    const s = game();
    const p = Object.values(s.players).find((x) => x.clubId !== s.userClubId && x.clubId !== FREE_AGENT && x.ability > 90)!;
    const ag = agentOf(s, p).id;
    adjustRelationship(s, ag, -50); const coldWage = wageDemand(s, p), coldFee = agentDemand(p, 20_000_000, s);
    adjustRelationship(s, ag, 100); const warmWage = wageDemand(s, p), warmFee = agentDemand(p, 20_000_000, s);
    expect(coldWage).toBeGreaterThanOrEqual(warmWage);
    expect(coldFee).toBeGreaterThan(warmFee);
    const f = agentPriceFactor(s, p);
    expect(f).toBeGreaterThanOrEqual(0.95); expect(f).toBeLessThanOrEqual(1.05);
    expect(askingPrice(s, p)).toBeGreaterThan(0);
  });

  it('signing a client (and paying the agent) improves the relationship', () => {
    const s = game(10);
    const p = Object.values(s.players).find((x) => x.clubId !== s.userClubId && x.clubId !== FREE_AGENT && s.clubs[x.clubId]?.league)!;
    const ag = agentOf(s, p).id, fee = 5_000_000;
    completeTransfer(s, p, { fee, upfront: 100, months: 0, appearanceFee: 0, goalBonus: 0, sellOn: 0, wage: wageDemand(s, p), years: 3, signingBonus: 0, releaseClause: 0, agentFee: agentDemand(p, fee, s), role: expectedRole(s, p), contractType: 'full-time' });
    expect(relationship(s, ag)).toBe(59);
  });
});

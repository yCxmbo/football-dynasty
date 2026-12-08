import { describe, expect, it } from 'vitest';
import { marketWage } from './market';
import { newGame } from './game';
import { moveAppeal, clubLoyalty, loyaltyWageFactor, preferenceWageFactor, preferenceWeights, transferPriority } from './transfer-preferences';

describe('individual transfer preferences', () => {
  it('assigns stable and varied priorities without advancing game randomness', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const before = s.rngState;
    const players = Object.values(s.players).slice(0, 100);
    const priorities = players.map(p => transferPriority(s, p));
    expect(new Set(priorities).size).toBe(4);
    expect(players.map(p => transferPriority(s, p))).toEqual(priorities);
    expect(s.rngState).toBe(before);
  });
  it('distinguishes playing time, prestige and financial priorities', () => {
    expect(preferenceWeights('playing time', 25).role).toBeGreaterThan(preferenceWeights('balanced', 25).role);
    expect(preferenceWeights('ambition', 25).prestige).toBeGreaterThan(preferenceWeights('balanced', 25).prestige);
    expect(preferenceWeights('ambition', 25).continental).toBeGreaterThan(preferenceWeights('balanced', 25).continental);
    expect(preferenceWeights('earnings', 25).wage).toBeGreaterThan(preferenceWeights('balanced', 25).wage);
    expect(preferenceWeights('balanced', 19).role).toBeGreaterThan(preferenceWeights('balanced', 25).role);
    expect(preferenceWeights('balanced', 32).wage).toBeGreaterThan(preferenceWeights('balanced', 25).wage);
  });
  it('applies modest wage premiums and concessions based on the move', () => {
    expect(preferenceWageFactor('playing time', 0, 1)).toBeCloseTo(1.05);
    expect(preferenceWageFactor('playing time', 0, -1)).toBeCloseTo(0.97);
    expect(preferenceWageFactor('ambition', 100, 0)).toBeCloseTo(0.96);
    expect(preferenceWageFactor('ambition', -100, 0)).toBeCloseTo(1.06);
    expect(preferenceWageFactor('earnings', 0, 0)).toBeCloseTo(1.04);
    expect(preferenceWageFactor('balanced', 0, 0)).toBe(1);
  });
});


describe('club loyalty', () => {
  it('rewards tenure and captaincy and reduces the premium for unhappy players', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const p = Object.values(s.players).find(p => p.clubId === 'bla')!;
    p.joined = s.year; p.captain = false;
    const initial = clubLoyalty(s, p);
    p.joined = s.year - 10; p.captain = true; p.morale = 'high';
    expect(clubLoyalty(s, p)).toBeGreaterThan(initial);
    const happy = loyaltyWageFactor(s, p, 'ash');
    expect(happy).toBeGreaterThan(1);
    expect(happy).toBeLessThanOrEqual(1.15);
    p.morale = 'low';
    expect(loyaltyWageFactor(s, p, 'ash')).toBeLessThan(happy);
    p.clubId = 'free';
    expect(loyaltyWageFactor(s, p, 'ash')).toBe(1);
  });
  it('makes ambitious players more receptive to a prestigious move without consuming randomness', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const p = Object.values(s.players).find(p => p.clubId === 'bla' && transferPriority(s, p) === 'ambition')!;
    p.joined = s.year - 8; p.morale = 'high';
    s.clubs.ash.reputation = s.clubs.bla.reputation;
    const before = s.rngState, equal = loyaltyWageFactor(s, p, 'ash');
    s.clubs.ash.reputation += 15;
    expect(loyaltyWageFactor(s, p, 'ash')).toBeLessThan(equal);
    expect(s.rngState).toBe(before);
  });
});


describe('AI transfer willingness', () => {
  it('makes settled players more expensive and less attractive to recruit', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const p = Object.values(s.players).find(p => p.clubId === 'bla')!;
    p.joined = s.year; p.captain = false; p.morale = 'low';
    const wage = marketWage(s, p, 'ash'), appeal = moveAppeal(s, p, 'ash');
    p.joined = s.year - 10; p.captain = true; p.morale = 'high';
    expect(marketWage(s, p, 'ash')).toBeGreaterThan(wage);
    expect(moveAppeal(s, p, 'ash')).toBeLessThan(appeal);
  });
});

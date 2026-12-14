import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { setupDomesticCupFixtures } from './competitions';
import { createRng } from './rng';

describe('scoped domestic cup fixtures', () => {
  it('regenerates a selected cup without disturbing other competitions', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const cup = Object.values(s.comps).find(c => c.kind === 'cup' && s.fixtures.some(f => f.comp === c.id))!;
    const previous = s.fixtures.filter(f => f.comp === cup.id);
    const others = s.fixtures.filter(f => f.comp !== cup.id);
    const scope = new Set([cup.id]);
    expect(() => setupDomesticCupFixtures(s, createRng(22), scope)).toThrow(RangeError);
    s.fixtures = others.slice();
    delete s.cups[cup.id];
    const otherCups = JSON.stringify(s.cups);
    setupDomesticCupFixtures(s, createRng(22), scope);
    const fresh = s.fixtures.filter(f => f.comp === cup.id);
    expect(fresh).toHaveLength(previous.length);
    expect(fresh.every(f => !f.result && !previous.some(old => old.id === f.id))).toBe(true);
    expect(s.fixtures.filter(f => f.comp !== cup.id)).toEqual(others);
    for (const f of fresh) {
      expect(s.calendar[f.matchday - 1].date).toBe(f.date);
      expect(f.round).toBe(cup.rounds![0]);
    }
    expect(s.cups[cup.id]).toBeDefined();
    const { [cup.id]: removed, ...remaining } = s.cups;
    expect(removed).toBeDefined();
    expect(JSON.stringify(remaining)).toBe(otherCups);
  });
});

import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { setupScopedContinental } from './competitions';
import { createRng } from './rng';

describe('scoped continental initialization', () => {
  it('regenerates one continental field without changing other competitions', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const c = Object.values(s.comps).find(c => c.kind === 'continental' && s.fixtures.some(f => f.comp === c.id))!;
    const old = s.fixtures.filter(f => f.comp === c.id);
    expect(setupScopedContinental(s, createRng(23), c.id)).toBe(false);
    s.fixtures = s.fixtures.filter(f => f.comp !== c.id);
    delete s.groups[c.id];
    delete s.cups[c.id];
    // A domestic Super Cup may share participants, but continental fields cannot.
    const others = JSON.stringify(s.fixtures);
    const field = [...s.qualified[c.id]];
    const calendar = s.calendar;
    s.calendar = [];
    expect(setupScopedContinental(s, createRng(23), c.id)).toBe(false);
    expect(JSON.stringify(s.fixtures)).toBe(others);
    s.calendar = calendar;
    expect(setupScopedContinental(s, createRng(23), c.id)).toBe(true);
    const fresh = s.fixtures.filter(f => f.comp === c.id);
    expect(fresh).toHaveLength(old.length);
    expect(fresh.every(f => !f.result && !old.some(o => o.id === f.id))).toBe(true);
    expect(JSON.stringify(s.fixtures.filter(f => f.comp !== c.id))).toBe(others);
    expect(new Set(s.groups[c.id].flat())).toEqual(new Set(field));
    for (const f of fresh) expect(s.calendar[f.matchday - 1].date).toBe(f.date);
  });
});

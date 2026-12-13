import { describe, expect, it } from 'vitest';
import { planFixtureRescheduling } from './fixture-rescheduling';
import { fixtureConflicts } from './fixture-conflict-audit';
import type { Fixture } from './types';

const match = (id: string, date: string, homeId: string, awayId: string, comp: string) => ({ id, date, homeId, awayId, comp });
const bounds = { from: '2026-08-08', through: '2026-08-20' };

describe('fixture rescheduling planner', () => {
  it('protects higher-priority competitions and finds a conflict-free postponement', () => {
    const fixtures = [
      match('league', '2026-08-08', 'a', 'b', 'league'),
      match('cup', '2026-08-08', 'a', 'c', 'cup'),
      match('other', '2026-08-11', 'b', 'd', 'league'),
    ];
    const before = JSON.stringify(fixtures);
    const plan = planFixtureRescheduling(fixtures, { ...bounds, priorities: { cup: 10 } });
    expect(plan).toEqual({ moves: [{ fixtureId: 'league', from: '2026-08-08', to: '2026-08-14' }], unresolved: [] });
    const applied = fixtures.map(f => ({ ...f, date: plan.moves.find(m => m.fixtureId === f.id)?.to ?? f.date }));
    expect(fixtureConflicts(applied)).toEqual([]);
    expect(JSON.stringify(fixtures)).toBe(before);
  });
  it('does not move completed, televised or explicitly protected fixtures', () => {
    const completed = { ...match('done', '2026-08-08', 'a', 'b', 'league'), result: {} as Fixture['result'] };
    const tv = { ...match('tv', '2026-08-08', 'a', 'c', 'cup'), tv: { day: 'Mon' as const, time: '20:00', shift: 2 } };
    const knockout = match('ko', '2026-08-12', 'a', 'd', 'playoff');
    const plan = planFixtureRescheduling([completed, tv, knockout], { ...bounds, protectedIds: ['ko'] });
    expect(plan.moves).toEqual([]);
    expect(plan.unresolved).toEqual(['tv', 'ko']);
  });
  it('reports conflicts when there is no legal date within the bounds', () => {
    const fixtures = [match('a', '2026-08-08', 'a', 'b', 'cup'), match('b', '2026-08-08', 'a', 'c', 'league')];
    expect(planFixtureRescheduling(fixtures, { ...bounds, through: '2026-08-09', protectedIds: ['a'] })).toEqual({ moves: [], unresolved: ['b'] });
  });
  it('rejects invalid bounds and duplicate fixture identifiers', () => {
    const f = match('a', '2026-08-08', 'a', 'b', 'league');
    expect(() => planFixtureRescheduling([f, f], bounds)).toThrow(RangeError);
    expect(() => planFixtureRescheduling([f], { ...bounds, through: '2026-08-07' })).toThrow(RangeError);
  });
});

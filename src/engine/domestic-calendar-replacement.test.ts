import { describe, expect, it } from 'vitest';
import { buildCalendarSlots } from './calendar-builder';
import { planDomesticCalendarReplacement } from './domestic-calendar-replacement';
import type { GameState } from './types';

const state = () => ({
  comps: { a: { kind: 'league' }, b: { kind: 'league' } },
  calendar: buildCalendarSlots([
    { comp: 'a', round: 'Matchday 1', date: '2026-08-08' },
    { comp: 'b', round: 'Matchday 1', date: '2026-08-15' },
    { comp: 'a', round: 'Matchday 2', date: '2026-08-15' },
    { comp: 'b', round: 'Matchday 2', date: '2026-08-22' },
  ], '2026-08-08'),
  fixtures: [
    { id: 'a1', comp: 'a', round: 'Matchday 1', date: '2026-08-08', matchday: 1, result: { score: [1, 0] } },
    { id: 'a2', comp: 'a', round: 'Matchday 2', date: '2026-08-15', matchday: 2, result: { score: [0, 0] } },
    { id: 'b1', comp: 'b', round: 'Matchday 1', date: '2026-08-15', matchday: 2, result: { score: [0, 1] } },
    { id: 'b2', comp: 'b', round: 'Matchday 2', date: '2026-08-22', matchday: 3 },
  ],
  matchday: 3,
  today: '2026-08-16',
}) as unknown as GameState;

const replacement = [
  { comp: 'a', round: 'Matchday 1', date: '2027-01-09' },
  { comp: 'a', round: 'Matchday 2', date: '2027-01-16' },
];
describe('domestic calendar replacement planning', () => {
  it('removes only completed scope and remaps unrelated fixtures without mutating the input', () => {
    const s = state();
    const before = JSON.stringify(s);
    const plan = planDomesticCalendarReplacement(s, new Set(['a']), replacement)!;
    expect(plan).toBeDefined();
    expect(plan.calendar.map(x => x.date)).toEqual(['2026-08-15', '2026-08-22', '2027-01-09', '2027-01-16']);
    expect(plan.calendar.map(x => x.index)).toEqual([1, 2, 3, 4]);
    expect(plan.calendar[0].week).toBe(2);
    expect(plan.matchday).toBe(2);
    expect(plan.fixtures).toEqual([{ ...s.fixtures[2], matchday: 1 }, { ...s.fixtures[3], matchday: 2 }]);
    expect(JSON.stringify(s)).toBe(before);
  });
  it('allows an unplayed same-day replacement but never rewinds past today', () => {
    const s = state();
    s.today = '2026-08-19';
    const rounds = [{ ...replacement[0], date: s.today }, replacement[1]];
    const plan = planDomesticCalendarReplacement(s, new Set(['a']), rounds);
    expect(plan).toBeDefined();
    expect(plan!.calendar[plan!.matchday - 1].date).toBe(s.today);
    s.today = '2026-08-20';
    expect(planDomesticCalendarReplacement(s, new Set(['a']), rounds)).toBeUndefined();
  });
  it('can extend an exhausted calendar without replaying completed slots', () => {
    const s = state();
    s.matchday = 4;
    s.today = '2027-01-09';
    s.fixtures[3].result = s.fixtures[0].result;
    const plan = planDomesticCalendarReplacement(s, new Set(['a']), replacement);
    expect(plan).toBeDefined();
    expect(plan!.calendar[plan!.matchday - 1].date).toBe(s.today);
    expect(plan!.fixtures.every(f => f.matchday < plan!.matchday && !!f.result)).toBe(true);
  });
  it('rejects unfinished competitions, past dates and active live matches', () => {
    const s = state();
    expect(planDomesticCalendarReplacement(s, new Set(['b']), replacement.map(e => ({ ...e, comp: 'b' })))).toBeUndefined();
    expect(planDomesticCalendarReplacement(s, new Set(['a']), [{ ...replacement[0], date: '2026-08-15' }])).toBeUndefined();
    delete s.fixtures[0].result;
    expect(planDomesticCalendarReplacement(s, new Set(['a']), replacement)).toBeUndefined();
    s.fixtures[0].result = s.fixtures[1].result;
    // Only the presence of a pending match is relevant to this rejection test.
    s.pendingLive = { active: {} } as unknown as GameState['pendingLive'];
    expect(planDomesticCalendarReplacement(s, new Set(['a']), replacement)).toBeUndefined();
  });
});

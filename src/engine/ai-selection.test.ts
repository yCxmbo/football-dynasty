import { describe, expect, it } from 'vitest';
import { newGame, squadOf } from './game';
import { pickLineup } from './match';
import { aiRotationPressure, aiSelectionFactor } from './ai-selection';
import type { Fixture } from './types';

const game = () => newGame({ seed: 73, userClubId: 'ash', managerName: 'Rotation', currency: 'EUR', experimentalIndependentRollover: true });

describe('AI selection workload', () => {
  it('prefers fresh comparable alternatives without excluding tired players', () => {
    const s = game();
    const p = squadOf(s, 'ash').find(p => p.pos === 'ST')!;
    const tired = { ...p, id: 'tired', ability: 110, condition: 90, trainingFatigue: 80, injuredFor: 0, suspendedFor: 0, squad: 'First team' as const };
    const fresh = { ...tired, id: 'fresh', ability: 105, trainingFatigue: 0 };
    expect(pickLineup([tired], '4-3-3', p => aiSelectionFactor(p, 2))).toContain('tired');
    expect(aiSelectionFactor(tired, 2)).toBeLessThan(aiSelectionFactor(fresh, 2));
    const squad = squadOf(s, 'ash').filter(p => p.pos !== 'ST').map(p => ({ ...p, ability: Math.min(p.ability, 80), condition: 100, trainingFatigue: 0 })).concat([tired, fresh]);
    const xi = pickLineup(squad, '4-3-3', p => aiSelectionFactor(p, 2));
    expect(xi[9]).toBe('fresh');
    expect(new Set(xi.filter(Boolean)).size).toBe(xi.filter(Boolean).length);
    expect(aiSelectionFactor(tired, 2)).toBeGreaterThanOrEqual(0.65);
  });
  it('increases rotation pressure for nearby completed and upcoming fixtures', () => {
    const s = game();
    const f = s.fixtures.find(f => f.homeId === 'ash' || f.awayId === 'ash')!;
    const current = { ...f, date: '2026-09-10' };
    const previous = { ...f, id: 'previous', date: '2026-09-08', result: {} as NonNullable<Fixture['result']> };
    const next = { ...f, id: 'next', date: '2026-09-12', result: undefined };
    s.fixtures = [current, previous, next];
    expect(aiRotationPressure(s, 'ash', current)).toBe(2);
    next.tv = { day: 'Mon', time: '20:00', shift: 2 };
    expect(aiRotationPressure(s, 'ash', current)).toBe(1);
    const p = { ...squadOf(s, 'ash')[0], pos: 'ST' as const, condition: 70, trainingFatigue: 20 };
    expect(aiSelectionFactor(p, 2)).toBeLessThan(aiSelectionFactor(p, 0));
    expect(aiSelectionFactor({ ...p, pos: 'GK' }, 2)).toBeGreaterThan(aiSelectionFactor(p, 2));
  });
});

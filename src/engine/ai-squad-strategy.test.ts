import { describe, expect, it } from 'vitest';
import type { Club, Player } from './types';
import { squadStrategy, squadStrategyBonus } from './ai-squad-strategy';

const club = (): Club => ({ balance: 100_000_000, wageBudget: 1_000_000, reputation: 70 } as Club);
const squad = (age: number): Player[] => Array.from({ length: 22 }, () => ({ age } as Player));

describe('dynamic AI squad strategy', () => {
  it('reacts to budgets and recovery instead of locking a club into one strategy', () => {
    const c = club();
    expect(squadStrategy(c, squad(25), 950_000, 30_000_000)).toBe('value');
    expect(squadStrategy(c, squad(25), 500_000, 1_000_000)).toBe('value');
    expect(squadStrategy(c, squad(25), 500_000, 30_000_000)).toBe('balanced');
  });
  it('prioritizes rebuilding an aging team even under ambitious ownership', () => {
    const c = club();
    c.ownership = { kind: 'private', available: 0, contributed: 0, strategy: 'ambitious' };
    expect(squadStrategy(c, squad(30), 500_000, 30_000_000)).toBe('rebuild');
    expect(squadStrategy(c, squad(25), 500_000, 30_000_000)).toBe('contend');
    c.ownership.strategy = 'cost';
    expect(squadStrategy(c, squad(30), 500_000, 30_000_000)).toBe('value');
  });
  it('prefers cheaper fees and recurring wages in the value strategy', () => {
    const p = { age: 23, ability: 110, potential: 135 };
    const bonus = (fee: number, wage: number) => squadStrategyBonus('value', p, 110, fee, 10_000_000, wage, 100_000);
    expect(bonus(1_000_000, 10_000)).toBeGreaterThan(bonus(9_000_000, 10_000));
    expect(bonus(1_000_000, 10_000)).toBeGreaterThan(bonus(1_000_000, 90_000));
  });
  it('differentiates youth development from immediate competitiveness', () => {
    const young = { age: 19, ability: 112, potential: 152 };
    const prime = { age: 27, ability: 135, potential: 138 };
    const bonus = (strategy: 'rebuild' | 'contend', p: typeof young) => squadStrategyBonus(strategy, p, 120, 2_000_000, 10_000_000, 10_000, 100_000);
    expect(bonus('rebuild', young)).toBeGreaterThan(bonus('rebuild', prime));
    expect(bonus('contend', prime)).toBeGreaterThan(bonus('contend', young));
  });
});

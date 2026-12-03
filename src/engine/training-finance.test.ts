import { describe, expect, it } from 'vitest';
import { newGame, playMatchday, squadOf, startNewSeason, totalMatchdays } from './game';
import { effects, injuryRisk, PRESETS, workload } from './training';
import { prizeMoney } from './finance';
import type { GameState } from './types';

const game = () => newGame({ seed: 8, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
const season = (s: GameState) => { for (let i = 0, n = totalMatchdays(s); i < n; i++) playMatchday(s); };

describe('training', () => {
  it('workload and injury risk follow the plan and intensity', () => {
    const s = game();
    expect(workload(s.training)).toBe(12);
    expect(injuryRisk(s.training)).toBe('medium');
    s.training.intensity = 'high';
    expect(injuryRisk(s.training)).toBe('high');
    s.training.week = structuredClone(PRESETS['Light week']); s.training.intensity = 'low';
    expect(injuryRisk(s.training)).toBe('low');
  });
  it('a development plan at high intensity grows young players faster than a light week', () => {
    const grow = (preset: string, intensity: 'low' | 'high') => {
      const s = game();
      s.training.week = structuredClone(PRESETS[preset]); s.training.intensity = intensity;
      season(s);
      const young = squadOf(s, 'ash').filter((p) => p.age <= 21);
      return young.reduce((a, p) => a + p.ability - (p.caStart ?? p.ability), 0) / young.length;
    };
    expect(effects({ week: PRESETS.Development, intensity: 'high', focus: {} }).development).toBeGreaterThan(effects({ week: PRESETS['Light week'], intensity: 'low', focus: {} }).development);
    expect(grow('Development', 'high')).toBeGreaterThan(grow('Light week', 'low'));
  });
  it('individual focus improves that attribute', () => {
    const s = game();
    // several young prospects, so one player's quiet season doesn't decide it
    const attr = 'Pace';
    const kids = squadOf(s, 'ash').filter((x) => x.age <= 21 && x.potential - x.ability > 20 && (x.attributes[attr] ?? 20) < 17).slice(0, 5);
    expect(kids.length).toBeGreaterThan(1);
    for (const p of kids) s.training.focus[p.id] = attr;
    const before = kids.reduce((a, p) => a + p.attributes[attr], 0);
    season(s);
    expect(kids.reduce((a, p) => a + s.players[p.id].attributes[attr], 0)).toBeGreaterThan(before);
  });
});

describe('finances', () => {
  it('records weekly income and costs, and pays prize money at season end', () => {
    const s = game();
    s.stories = { done: [{ id: 'takeover', year: s.year, outcome: '', players: [] }] }; // no new owners' money this season: just the books
    const start = s.clubs.ash.balance;
    season(s);
    const L = s.ledger;
    expect(L.income.gate).toBeGreaterThan(0);
    expect(L.income.tv).toBeGreaterThanOrEqual(22_000_000);
    expect(L.expenses.wages).toBeGreaterThan(0);
    expect(L.balanceHistory.length).toBe(s.leagueWeeks + 1);
    const before = s.clubs.ash.balance;
    startNewSeason(s);
    expect(s.lastLedger!.income.prize).toBeGreaterThanOrEqual(prizeMoney(12, 12, 1));
    expect(s.clubs.ash.balance).toBeGreaterThan(before);
    expect(Math.abs(before - start)).toBeLessThan(60_000_000);
  });
});

describe('league merit prize pool', () => {
  it('allocates a fixed share of annual broadcast income across league positions', () => {
    for (const [clubs, rounds, tv] of [[12, 22, 1_000_000], [20, 38, 2_000_000], [16, 30, 450_000], [12, 33, 1_000_000]]) {
      const prizes = Array.from({ length: clubs }, (_, i) => prizeMoney(i + 1, clubs, tv, rounds));
      expect(Math.abs(prizes.reduce((a, b) => a + b, 0) - clubs * rounds * tv * 0.25)).toBeLessThanOrEqual(clubs / 2);
      expect(prizes.every((v, i) => v > 0 && (i === 0 || prizes[i - 1] > v))).toBe(true);
      expect(prizes[0] / prizes[clubs - 1]).toBeLessThan(9);
    }
  });
  it('scales with competition broadcast value and scheduled rounds', () => {
    expect(prizeMoney(1, 12, 2_000_000, 22)).toBeCloseTo(2 * prizeMoney(1, 12, 1_000_000, 22), -1);
    expect(prizeMoney(1, 12, 1_000_000, 44)).toBeCloseTo(2 * prizeMoney(1, 12, 1_000_000, 22), -1);
    expect(prizeMoney(13, 12)).toBe(0);
  });
});

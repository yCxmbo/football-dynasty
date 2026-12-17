import { describe, expect, it } from 'vitest';
import { newGame, squadOf } from './game';
import { pickAIBench } from './ai-bench';
import type { Player } from './types';

describe('AI bench selection', () => {
  const game = () => newGame({ seed: 73, userClubId: 'ash', managerName: 'Bench', currency: 'EUR' });
  it('reserves a keeper and covers multiple units without duplicate players', () => {
    const s = game();
    const base = squadOf(s, 'ash')[0];
    const make = (id: string, pos: Player['pos'], ability: number): Player => ({ ...base, id, pos, positions: {}, ability, condition: 100, trainingFatigue: 0, squad: 'First team', injuredFor: 0, suspendedFor: 0 });
    const pool = [make('keeper','GK',60), make('def','CB',100), make('back','LB',100), make('mid','CM',100), make('wing','LW',100), make('striker','ST',100), make('extra','ST',150)];
    const bench = pickAIBench(pool, [], '4-3-3', 2, 6);
    expect(bench[0].id).toBe('keeper');
    expect(bench.map(p=>p.pos)).toEqual(['GK','CB','LB','CM','LW','ST']);
    expect(new Set(bench.map(p=>p.id)).size).toBe(6);
  });
  it('excludes unavailable starters and candidates violating cumulative limits', () => {
    const s = game();
    const base = squadOf(s, 'ash')[0];
    const make = (id: string): Player => ({ ...base, id, pos:'ST', positions:{}, ability:100, condition:100, trainingFatigue:0, squad:'First team', injuredFor:0, suspendedFor:0 });
    const starter = make('starter'), injured = {...make('injured'), injuredFor:2}, tired = {...make('tired'), trainingFatigue:90}, fresh = make('fresh'), banned = {...make('banned'), ability:200};
    const bench = pickAIBench([starter, injured, tired, fresh, banned], [starter], '4-3-3', 2, 3, b=> b.length <= 1 && !b.some(p=>p.id==='banned'));
    expect(bench.map(p=>p.id)).toEqual(['fresh']);
  });
});

import { describe, expect, it } from 'vitest';
import { adaptToMatch, aiInstructions, DEFAULT_INSTRUCTIONS, instructionEffects, type Instructions } from './instructions';
import { newGame, setInstructions, squadOf, startUserMatch } from './game';
import { createLive, runToEnd } from './live';
import type { Player } from './types';

const game = () => newGame({ seed: 121, userClubId: 'ash', managerName: 'T', currency: 'EUR' });

describe('instruction effects', () => {
  it('each choice trades something', () => {
    const att = instructionEffects({ ...DEFAULT_INSTRUCTIONS, mentality: 'attacking' });
    expect(att.atk).toBeGreaterThan(1); expect(att.def).toBeLessThan(1);
    const press = instructionEffects({ ...DEFAULT_INSTRUCTIONS, press: 'high' });
    expect(press.oppMid).toBeLessThan(1); expect(press.fatigue).toBeGreaterThan(1);
    const high = (opp: Instructions) => instructionEffects({ ...DEFAULT_INSTRUCTIONS, line: 'high' }, opp).def;
    expect(high({ ...DEFAULT_INSTRUCTIONS, tempo: 'fast' })).toBeLessThan(high(DEFAULT_INSTRUCTIONS));
  });
  it('coordinated high pressing disrupts slow short build-up more than isolated pressing', () => {
    const build: Partial<Instructions> = { passing: 'short', tempo: 'slow' };
    const isolated = instructionEffects(build, { press: 'high' });
    const coordinated = instructionEffects(build, { press: 'high', block: 'high' });
    expect(coordinated.mid).toBeCloseTo(isolated.mid * 0.97);
    const short = instructionEffects({ passing: 'short', tempo: 'normal' }, { press: 'high', block: 'high' });
    expect(short.mid).toBeGreaterThan(coordinated.mid);
  });
  it('direct counters exploit a high line more than a normal line', () => {
    const attack: Partial<Instructions> = { passing: 'direct', onWin: 'counter' };
    expect(instructionEffects(attack, { line: 'high' }).atk)
      .toBeCloseTo(instructionEffects(attack, { line: 'normal' }).atk * 1.03 * 1.02);
  });
  it('wide flank play exploits narrow opponents without an unconditional bonus', () => {
    const attack: Partial<Instructions> = { width: 'wide', approach: 'flanks' };
    expect(instructionEffects(attack, { width: 'narrow' }).atk)
      .toBeCloseTo(instructionEffects(attack, { width: 'normal' }).atk * 1.025 * 1.02);
  });
  it('counterpressing short distribution trades extra disruption for fatigue', () => {
    const press: Partial<Instructions> = { press: 'high', onLoss: 'counterpress' };
    const againstShort = instructionEffects(press, { passing: 'short' });
    const againstMixed = instructionEffects(press, { passing: 'mixed' });
    expect(againstShort.oppMid).toBeCloseTo(againstMixed.oppMid * 0.985);
    expect(againstShort.fatigue).toBeCloseTo(againstMixed.fatigue * 1.035);
  });
  it('central short passing exploits space between a high block and deep line', () => {
    const attack: Partial<Instructions> = { approach: 'middle', passing: 'short' };
    expect(instructionEffects(attack, { block: 'high', line: 'deep' }).atk)
      .toBeCloseTo(instructionEffects(attack, { block: 'high', line: 'normal' }).atk * 1.025);
    expect(instructionEffects({ approach: 'middle', passing: 'direct' }, { block: 'high', line: 'deep' }).atk)
      .toBeCloseTo(instructionEffects({ approach: 'middle', passing: 'direct' }, { block: 'high', line: 'normal' }).atk);
  });
  it('computer sides chase deficits and protect leads according to the clock', () => {
    expect(aiInstructions(60, -1, 1).mentality).toBe('attacking');
    expect(aiInstructions(60, -2, 1).mentality).toBe('very attacking');
    expect(aiInstructions(70, 2, 1).mentality).toBe('defensive');
    expect(aiInstructions(80, 1, 1).mentality).toBe('defensive');
    expect(aiInstructions(86, 1, 1).mentality).toBe('very defensive');
    expect(aiInstructions(10, 0, 1)).toEqual(DEFAULT_INSTRUCTIONS);
  });

  it('late level games reflect relative team strength', () => {
    expect(aiInstructions(82, 0, 1.2)).toMatchObject({ mentality: 'positive', press: 'high', tempo: 'fast' });
    expect(aiInstructions(82, 0, 0.8)).toMatchObject({ mentality: 'cautious', line: 'deep', block: 'low' });
    expect(aiInstructions(82, 0, 1)).toEqual(DEFAULT_INSTRUCTIONS);
  });

  it('AI changes its attacking approach to exploit the opponent shape', () => {
    expect(aiInstructions(30, 0, 1, { width: 'narrow' })).toMatchObject({ approach: 'flanks', width: 'wide' });
    expect(aiInstructions(30, 0, 1, { line: 'high' })).toMatchObject({ passing: 'direct', onWin: 'counter', tempo: 'fast' });
    expect(aiInstructions(30, 0, 1, { block: 'low' }).finalThird).toBe('shoot');
    expect(aiInstructions(30, 0, 1, { press: 'high' }).passing).toBe('direct');
  });

  it('AI adjusts its defensive shape to the opponent attack', () => {
    expect(aiInstructions(30, 0, 1, { onWin: 'counter' })).toMatchObject({ line: 'deep', block: 'low' });
    expect(aiInstructions(30, 0, 1, { width: 'wide', approach: 'flanks' })).toMatchObject({ line: 'deep', block: 'low' });
    expect(aiInstructions(30, 0, 1, { passing: 'short', tempo: 'slow' })).toMatchObject({ press: 'high', block: 'high' });
    // A slow build-up does not justify stepping up when the same side threatens counters or wide attacks.
    expect(aiInstructions(30, 0, 1, { passing: 'short', tempo: 'slow', onWin: 'counter' })).toMatchObject({ line: 'deep', block: 'low' });
    expect(aiInstructions(30, 0, 1, { passing: 'short', tempo: 'slow', width: 'wide' })).toMatchObject({ line: 'deep', block: 'low', press: 'medium' });
    // Chasing a game remains aggressive even when the opponent threatens on the break.
    expect(aiInstructions(65, -2, 1, { onWin: 'counter' }).mentality).toBe('very attacking');
  });
});

describe('in matches', () => {
  const sides = (s: ReturnType<typeof game>) => {
    const ft = (id: string) => squadOf(s, id).filter((p) => p.squad === 'First team');
    const xi = (l: Player[]) => [l.find((p) => p.pos === 'GK')!, ...l.filter((p) => p.pos !== 'GK').slice(0, 10)];
    const ids = Object.keys(s.clubs).filter((id) => id !== 'ash');
    return { a: xi(ft('ash')), b: xi(ft(ids[0])) };
  };
  const run = (s: ReturnType<typeof game>, instr: Instructions, n = 120) => {
    const { a, b } = sides(s);
    let goals = 0, cond = 0;
    for (let i = 0; i < n; i++) {
      const lm = createLive(1000 + i, { xi: a, bench: [], formation: '4-3-3', name: 'A', user: true, instr }, { xi: b, bench: [], formation: '4-3-3', name: 'B', user: true }, 'Ground');
      runToEnd(lm);
      goals += lm.score[0] + lm.score[1];
      cond += a.reduce((x, p) => x + lm.players[p.id].condition, 0) / a.length;
    }
    return { goals: goals / n, cond: cond / n };
  };
  it('open, fast football makes for more goals; a high press tires the side', () => {
    const s = game();
    const open = run(s, { ...DEFAULT_INSTRUCTIONS, mentality: 'attacking', press: 'medium', tempo: 'fast', width: 'normal', line: 'high', passing: 'direct' });
    const shut = run(s, { ...DEFAULT_INSTRUCTIONS, mentality: 'defensive', press: 'low', tempo: 'slow', width: 'narrow', line: 'deep', block: 'low', onWin: 'hold' });
    expect(open.goals).toBeGreaterThan(shut.goals * 1.15);
    const press = run(s, { ...DEFAULT_INSTRUCTIONS, press: 'high' }, 30), calm = run(s, { ...DEFAULT_INSTRUCTIONS, press: 'low' }, 30);
    expect(press.cond).toBeLessThan(calm.cond - 3);
  });
  it('your saved instructions go into your matches', () => {
    const s = game();
    setInstructions(s, { press: 'high', width: 'wide' });
    const lm = startUserMatch(s)!;
    const mine = lm.home.user ? lm.home : lm.away;
    expect(mine.instr).toMatchObject({ press: 'high', width: 'wide', mentality: 'balanced' });
  });
});

describe('AI match feedback', () => {
  const feedback = { minute: 45, goalDiff: 0, xgFor: 0.7, xgAgainst: 0.7, shotsFor: 5, shotsAgainst: 5, condition: 80, players: 11, opponentPlayers: 11 };
  it('leaves balanced evidence and the original plan unchanged', () => {
    expect(adaptToMatch(DEFAULT_INSTRUCTIONS, feedback)).toEqual(DEFAULT_INSTRUCTIONS);
    expect(DEFAULT_INSTRUCTIONS.press).toBe('medium');
  });
  it('protects a numerically disadvantaged side', () => {
    expect(adaptToMatch(DEFAULT_INSTRUCTIONS, { ...feedback, players: 10 })).toMatchObject({ line: 'deep', block: 'low', onLoss: 'regroup', onWin: 'counter' });
  });
  it('responds to sustained opposition pressure', () => {
    expect(adaptToMatch(DEFAULT_INSTRUCTIONS, { ...feedback, xgAgainst: 1.8, shotsAgainst: 12 })).toMatchObject({ line: 'deep', block: 'low', onLoss: 'regroup' });
  });
  it('takes more initiative when struggling to create chances, but not while leading', () => {
    const f = { ...feedback, xgFor: 0.2, shotsFor: 2 };
    expect(adaptToMatch(DEFAULT_INSTRUCTIONS, f)).toMatchObject({ mentality: 'positive', finalThird: 'shoot' });
    expect(adaptToMatch(DEFAULT_INSTRUCTIONS, { ...f, goalDiff: 1 }).mentality).toBe('balanced');
  });
  it('reduces pressing for tired players while preserving late comeback tempo', () => {
    const plan = aiInstructions(80, -1, 1);
    expect(adaptToMatch({ ...plan, onLoss: 'counterpress' }, { ...feedback, minute: 80, goalDiff: -1, condition: 60 })).toMatchObject({ mentality: 'very attacking', tempo: 'fast', press: 'medium', onLoss: 'mixed' });
  });
});

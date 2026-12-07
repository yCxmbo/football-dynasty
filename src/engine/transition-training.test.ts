import { describe, expect, it } from 'vitest';
import { defaultTraining } from './training';
import { transitionKnowledge, transitionTrainingWeek, transitionModifiers } from './transition-training';
import type { GameState, Player } from './types';
describe('transition training', () => {
  it('is neutral for legacy players and matches', () => {
    expect(transitionModifiers({onWin:'counter',onLoss:'counterpress'})).toEqual({attack:1,recovery:1,press:1});
  });
  it('prioritizes configured transitions and excludes injured players', () => {
    const s = {userClubId:'ash',training:defaultTraining(),instructions:{onWin:'counter',onLoss:'regroup'}} as GameState;
    const p = {clubId:'ash',squad:'First team',injuredFor:0} as Player;
    const injured = {...p,injuredFor:2};
    transitionTrainingWeek(s,[p,injured]);
    const k = transitionKnowledge(p);
    expect(k.counter).toBeGreaterThan(k.press);
    expect(k.recovery).toBeGreaterThan(k.press);
    expect(transitionKnowledge(injured).counter).toBe(50);
    p.clubId='other';
    expect(transitionKnowledge(p).counter).toBe(50);
  });
  it('bounds benefits and requires matching instructions', () => {
    const k={counter:100,recovery:100,press:100};
    expect(transitionModifiers({onWin:'counter',onLoss:'counterpress'},k)).toEqual({attack:1.015,recovery:1,press:0.985});
    expect(transitionModifiers(undefined,k)).toEqual({attack:1,recovery:1,press:1});
  });
});

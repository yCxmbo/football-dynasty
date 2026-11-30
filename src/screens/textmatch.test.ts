import { describe, expect, it } from 'vitest';
import { builtinWorld } from '../engine/builtin';
import { newGame, startUserMatch } from '../engine/game';
import { runToEnd } from '../engine/live';
import { isKeyEvent, matchSummary } from './TextMatch';

describe('text-first match', () => {
  it('a summary names the score, scorers and stats; only key events are announced', () => {
    const w = builtinWorld();
    const s = newGame({ seed: 71, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
    const lm = startUserMatch(s)!;
    runToEnd(lm);
    const sum = matchSummary(lm, ['Home', 'Away']);
    expect(sum).toContain(`Home ${lm.score[0]}–${lm.score[1]} Away`);
    expect(sum).toMatch(/Shots \d+–\d+/);
    const keys = lm.events.filter(isKeyEvent);
    expect(keys.length).toBeGreaterThan(0);
    expect(keys.length).toBeLessThan(lm.events.length);
    expect(keys.every((e) => ['goal', 'penalty', 'owngoal', 'red', 'yellow', 'sub', 'injury', 'whistle'].includes(e.type))).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { dismissGuide, guideSteps, guideVisible, noteVisit } from './guide';
import { addAssignment } from './network';

describe('first-season guide', () => {
  it('ticks steps off from what you do, and can be hidden', () => {
    const s = newGame({ seed: 4, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    expect(guideSteps(s).every((x) => !x.done)).toBe(true);
    noteVisit(s, 'squad');
    s.formation = s.formation === '4-4-2' ? '4-3-3' : '4-4-2';
    addAssignment(s, { kind: 'brief', brief: {} }, 4);
    const done = guideSteps(s).filter((x) => x.done).map((x) => x.id);
    expect(done).toEqual(expect.arrayContaining(['squad', 'tactics', 'scout']));
    expect(guideVisible(s)).toBe(true);
    dismissGuide(s);
    expect(guideVisible(s)).toBe(false);
  });
});

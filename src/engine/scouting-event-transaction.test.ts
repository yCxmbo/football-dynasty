import { describe, expect, it } from 'vitest';
import { newGame, today } from './game';
import { addAssignment } from './network';
import { configureCoverage } from './scouting-coverage';
import { runScoutingEvent } from './scouting-event-transaction';
import { scheduleDailyEvent, dueDailyEvents } from './daily-event-queue';
import { executeDueDailyEvents } from './daily-event-executor';

describe('scoped scheduled scouting transaction', () => {
  it('restores manager data and retains the event on failure, then commits a successful retry', () => {
    const s = newGame({ seed: 73, userClubId: 'ash', managerName: 'Scout', currency: 'EUR', experimentalIndependentRollover: true });
    expect(addAssignment(s, { kind: 'brief' }, 2)).toBeNull();
    const date = today(s);
    expect(scheduleDailyEvent(s, { id: 'report', kind: 'scouting', date, minute: 660, subjectId: 'ash' })).toBe(true);
    configureCoverage(s,'domestic',100000);
    const before = structuredClone({ network: s.network, scoutingCoverage:s.scoutingCoverage, scoutingIntel:s.scoutingIntel, knowledge: s.knowledge, inbox: s.inbox, nextId: s.nextId, simStop: s.simStop });
    const players = s.players;
    expect(() => executeDueDailyEvents(s, date, {
      scouting: e => runScoutingEvent(s, e.subjectId, () => {
        s.network!.assignments[0].found++;
        s.knowledge.test = 99;
        s.scoutingIntel={test:{clubId:'ash',source:'network',lastSeen:date,applied:0}};
        s.scoutingCoverage!.ash.familiarity.test=99;
        s.inbox.pop();
        s.nextId++;
        throw new Error('interrupted');
      }),
    })).toThrow('interrupted');
    expect({ network: s.network, scoutingCoverage:s.scoutingCoverage, scoutingIntel:s.scoutingIntel, knowledge: s.knowledge, inbox: s.inbox, nextId: s.nextId, simStop: s.simStop }).toEqual(before);
    expect(s.players).toBe(players);
    expect(dueDailyEvents(s, date).map(e => e.id)).toEqual(['report']);
    expect(executeDueDailyEvents(s, date, {
      scouting: e => runScoutingEvent(s, e.subjectId, () => { s.network!.assignments[0].found++; }),
    })).toEqual(['report']);
    expect(s.network!.assignments[0].found).toBe(before.network!.assignments[0].found + 1);
    expect(dueDailyEvents(s, date)).toEqual([]);
  });
});

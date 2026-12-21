import { describe, expect, it } from 'vitest';
import { communicationMatchFactor, communicationScore, progressCommunication, recordCommunicationMove, suppliedCommunication, workingLanguage } from './player-communication';
import type { GameState, Player } from './types';

const state = () => ({
  experimentalIndependentRollover: true, players: {},
  clubs: { a: { country: 'eng' }, b: { country: 'esp' }, c: { country: 'arg' }, d: { country: 'unknown' }, e: { country: 'bel', workingLanguage: 'fr' } },
} as unknown as GameState);
const player = (id = 'p', clubId = 'b') => ({ id, clubId, nationality: 'ESP', ability: 140, morale: 'ok' } as unknown as Player);

describe('simulated club language communication', () => {
  it('uses the previous club, not nationality, and retains scores across repeated moves', () => {
    const s = state(), p = player();
    recordCommunicationMove(s,p,'a');
    expect(p.communication?.scores).toEqual({ en: 100, es: 25 });
    p.communication!.scores.es = 70;
    p.clubId = 'a';
    recordCommunicationMove(s,p,'b');
    expect(communicationScore(p,'en')).toBe(100);
    p.clubId = 'c';
    recordCommunicationMove(s,p,'a');
    expect(communicationScore(p,'es')).toBe(70);
    expect(p.ability).toBe(140);
  });

  it('does not introduce a language barrier on moves sharing a working language', () => {
    const s = state(), p = player();
    recordCommunicationMove(s,p,'c');
    expect(p.communication).toBeUndefined();
    expect(communicationMatchFactor([p], 'es')).toBe(1);
  });

  it('recognizes prior competitive experience and custom club language overrides', () => {
    const s = state(), p = player();
    p.independentCareer = [{ clubId: 'c', country: 'arg', apps: 12 } as NonNullable<Player['independentCareer']>[number]];
    recordCommunicationMove(s,p,'a');
    expect(communicationScore(p,'es')).toBe(65);
    expect(workingLanguage(s.clubs.e)).toBe('fr');
    expect(workingLanguage(s.clubs.d)).toBeUndefined();
  });

  it('learns once per day and benefits from current teammate support', () => {
    const s = state(), p = player(), mentor = player('m');
    s.players.m = mentor;
    recordCommunicationMove(s,p,'a');
    progressCommunication(s,p,'2026-07-01');
    progressCommunication(s,p,'2026-07-01');
    expect(communicationScore(p,'es')).toBe(25.4);
    p.adaptation = { country: 'esp', joinedOn: '2026-07-01', settlesOn: '2026-09-14', support: { bonusDays: 0.5, lastOn: '2026-07-01', mentorId: 'm', clubId: 'b' } };
    progressCommunication(s,p,'2026-07-02');
    expect(communicationScore(p,'es')).toBe(26);
    mentor.clubId = 'a';
    progressCommunication(s,p,'2026-07-03');
    expect(communicationScore(p,'es')).toBe(26.4);
    p.communication!.scores.es = 99.9;
    progressCommunication(s,p,'2026-07-04');
    expect(communicationScore(p,'es')).toBe(100);
  });

  it('bounds match coordination, supports supplied scores and leaves old saves neutral', () => {
    const s = state(), p = player(), old = player('old');
    p.communication = suppliedCommunication({ es: -5, en: 105, fr: NaN });
    expect(p.communication?.scores).toEqual({ es: 0, en: 100 });
    expect(communicationMatchFactor([p,old],'es')).toBeCloseTo(0.99);
    expect(communicationMatchFactor([p],undefined)).toBe(1);
    s.experimentalIndependentRollover = false;
    recordCommunicationMove(s,old,'a');
    expect(old.communication).toBeUndefined();
    progressCommunication(s,p,'2026-07-01');
    expect(communicationScore(p,'es')).toBe(0);
  });
});

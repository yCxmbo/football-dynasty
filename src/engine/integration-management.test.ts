import { describe, expect, it } from 'vitest';
import { integrationMentorOptions, progressAdaptationMentoring, setIntegrationMentor } from './adaptation-mentoring';
import { canStartLanguageCourse, languageCourseDays, progressCommunication, recordCommunicationMove, startLanguageCourse, stopLanguageCourse } from './player-communication';
import { recordPlayerMove } from './player-adaptation';
import type { GameState, Player } from './types';

const world = () => ({
  experimentalIndependentRollover: true, userClubId: 'a', today: '2026-07-01', players: {},
  clubs: { a: { country: 'esp' }, b: { country: 'eng' }, c: { country: 'esp' } }
} as unknown as GameState);
const newcomer = (id: string, clubId = 'a') => ({
  id, clubId, age: 23, squad: 'First team', morale: 'ok', attributes: { Leadership: 10 },
  adaptation: { country: 'esp', joinedOn: '2026-07-01', settlesOn: '2026-09-14' },
  communication: { scores: { es: 25 } },
} as unknown as Player);
const veteran = (id: string, leadership: number, clubId = 'a') => ({
  id, clubId, age: 30, squad: 'First team', morale: 'ok', attributes: { Leadership: leadership },
} as unknown as Player);
const add = (s: GameState, ...ps: Player[]) => { for (const p of ps) s.players[p.id] = p; };

describe('manager-directed integration', () => {
  it('limits course capacity, prevents duplicate enrollment and rejects other clubs', () => {
    const s = world(), a = newcomer('a'), b = newcomer('b'), c = newcomer('c'), d = newcomer('d'), foreign = newcomer('foreign', 'c');
    add(s,a,b,c,d,foreign);
    expect(startLanguageCourse(s,a.id)).toBe(true);
    expect(startLanguageCourse(s,a.id)).toBe(false);
    expect(startLanguageCourse(s,b.id)).toBe(true);
    expect(startLanguageCourse(s,c.id)).toBe(true);
    expect(canStartLanguageCourse(s,d)).toBe(false);
    expect(startLanguageCourse(s,foreign.id)).toBe(false);
    expect(stopLanguageCourse(s,a.id)).toBe(true);
    expect(startLanguageCourse(s,d.id)).toBe(true);
  });

  it('boosts daily learning once, expires after 30 days and clears on transfer', () => {
    const s = world(), p = newcomer('p'); add(s,p);
    expect(startLanguageCourse(s,p.id)).toBe(true);
    expect(languageCourseDays(s,p)).toBe(30);
    progressCommunication(s,p,'2026-07-01');
    progressCommunication(s,p,'2026-07-01');
    expect(p.communication?.scores.es).toBe(25.8);
    expect(languageCourseDays(s,p,'2026-07-31')).toBe(0);
    progressCommunication(s,p,'2026-07-31');
    expect(p.communication?.scores.es).toBe(26.2);
    p.clubId = 'c';
    recordCommunicationMove(s,p,'a');
    expect(p.communication?.course).toBeUndefined();
    expect(p.communication?.scores.es).toBe(26.2);
  });

  it('prioritizes a manual selection over automatic and youth pairing, without double booking', () => {
    const s = world(), a = newcomer('a'), b = newcomer('b'), m = veteran('m',16), n = veteran('n',18);
    add(s,a,b,m,n);
    expect(setIntegrationMentor(s,b.id,m.id)).toBe(true);
    expect(integrationMentorOptions(s,a).map(q => q.id)).toEqual(['n']);
    expect(setIntegrationMentor(s,a.id,m.id)).toBe(false);
    progressAdaptationMentoring([a,b,m,n],'2026-07-01',[{ mentor: 'm', pupil: 'a', since: 2026 }]);
    expect(b.adaptation?.support?.mentorId).toBe('m');
    expect(a.adaptation?.support?.mentorId).toBe('n');
  });

  it('falls back when a selected mentor leaves and clears old requests on domestic moves', () => {
    const s = world(), p = newcomer('p'), m = veteran('m',18), n = veteran('n',14);
    add(s,p,m,n);
    expect(setIntegrationMentor(s,p.id,m.id)).toBe(true);
    m.clubId = 'c';
    progressAdaptationMentoring([p,m,n],'2026-07-01');
    expect(p.adaptation?.support?.mentorId).toBe('n');
    p.clubId = 'c';
    recordPlayerMove(s,p,'a');
    expect(p.adaptation?.requestedMentor).toBeUndefined();
    expect(p.adaptation?.support?.bonusDays).toBe(0.5);
  });

  it('does not enable the management controls in legacy careers or for settled pupils', () => {
    const s = world(), p = newcomer('p'), m = veteran('m',18); add(s,p,m);
    s.experimentalIndependentRollover = false;
    expect(startLanguageCourse(s,p.id)).toBe(false);
    expect(setIntegrationMentor(s,p.id,m.id)).toBe(false);
    s.experimentalIndependentRollover = true; s.today = '2026-10-01';
    expect(setIntegrationMentor(s,p.id,m.id)).toBe(false);
  });
});

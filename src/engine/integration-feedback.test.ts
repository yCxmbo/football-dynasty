import { describe, expect, it } from 'vitest';
import { holdIntegrationMeeting, integrationFeedback, integrationMeetingCooldown } from './integration-feedback';
import { settlingDaysRemaining } from './player-adaptation';
import { startLanguageCourse } from './player-communication';
import type { GameState, Player } from './types';

const world = () => ({
  experimentalIndependentRollover: true, userClubId: 'a', today: '2026-07-01', players: {}, clubs: { a: { country: 'esp' }, b: { country: 'esp' } },
} as unknown as GameState);
const newcomer = (id = 'p', clubId = 'a') => ({
  id, name: id, clubId, squad: 'First team', age: 23, morale: 'ok', ability: 130,
  adaptation: { country: 'esp', joinedOn: '2026-07-01', settlesOn: '2026-09-14' },
  communication: { scores: { es: 25 } },
} as unknown as Player);

describe('integration meetings and staff feedback', () => {
  it('supports settling and trust, and enforces a two-week cooldown', () => {
    const s = world(), p = newcomer(); s.players[p.id] = p;
    expect(holdIntegrationMeeting(s,p.id)).toBe(true);
    expect(settlingDaysRemaining(p,s.today!)).toBe(73);
    expect(s.playerTrust?.[p.id]?.score).toBe(52);
    expect(holdIntegrationMeeting(s,p.id)).toBe(false);
    s.today = '2026-07-14';
    expect(integrationMeetingCooldown(p,s.today)).toBe(1);
    expect(holdIntegrationMeeting(s,p.id)).toBe(false);
    s.today = '2026-07-15';
    expect(holdIntegrationMeeting(s,p.id)).toBe(true);
    expect(p.adaptation?.meeting?.bonusDays).toBe(4);
    expect(p.ability).toBe(130);
  });

  it('advises on missing support once after two weeks', () => {
    const s = world(), p = newcomer(); s.players[p.id] = p;
    expect(integrationFeedback(s,p,'2026-07-14')).toBeUndefined();
    const notice = integrationFeedback(s,p,'2026-07-15');
    expect(notice?.subject).toBe('Integration advice: p');
    expect(notice?.body.length).toBe(3);
    expect(notice?.link?.id).toBe(p.id);
    expect(integrationFeedback(s,p,'2026-07-16')).toBeUndefined();
  });

  it('does not recommend support that is already provided', () => {
    const s = world(), p = newcomer(), m = newcomer('m'); s.players[p.id] = p; s.players[m.id] = m;
    expect(startLanguageCourse(s,p.id)).toBe(true);
    p.adaptation!.support = { clubId: 'a', mentorId: m.id, lastOn: '2026-07-15', bonusDays: 2 };
    expect(integrationFeedback(s,p,'2026-07-15')).toBeUndefined();
    m.clubId = 'b';
    const notice = integrationFeedback(s,p,'2026-07-16');
    expect(notice?.body).toEqual(['The player is still adapting to the club after two weeks.','Consider assigning an experienced integration mentor.']);
  });

  it('notifies completion once, including meetings between daily phases', () => {
    const s = world(), p = newcomer(); s.players[p.id] = p;
    s.today = '2026-09-12';
    expect(holdIntegrationMeeting(s,p.id)).toBe(true);
    expect(settlingDaysRemaining(p,s.today)).toBe(0);
    expect(integrationFeedback(s,p,'2026-09-13')?.subject).toBe('p has settled in');
    expect(integrationFeedback(s,p,'2026-09-14')).toBeUndefined();
  });

  it('does not backfill expired adaptation or expose other clubs and legacy careers', () => {
    const s = world(), p = newcomer(), q = newcomer('q','b'); s.players[p.id] = p; s.players[q.id] = q;
    expect(integrationFeedback(s,p,'2026-10-01')).toBeUndefined();
    expect(integrationFeedback(s,q,'2026-07-15')).toBeUndefined();
    expect(holdIntegrationMeeting(s,q.id)).toBe(false);
    s.experimentalIndependentRollover = false;
    expect(holdIntegrationMeeting(s,p.id)).toBe(false);
    expect(integrationFeedback(s,p,'2026-07-15')).toBeUndefined();
  });
});

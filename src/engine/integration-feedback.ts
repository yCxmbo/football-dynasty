import type { GameState, InboxMessage, Player } from './types';
import { dateOf } from './windows';
import { settlingLoad } from './player-adaptation';
import { adjustPlayerTrust } from './player-trust';
import { communicationScore, languageCourseDays, workingLanguage } from './player-communication';

const DAY = 86_400_000;
const dateValid = (date: string) => Number.isFinite(Date.parse(date)) && new Date(Date.parse(date)).toISOString().slice(0,10) === date;

function eligible(s: GameState, p: Player): boolean {
  return !!s.experimentalIndependentRollover && p.clubId === s.userClubId && p.squad === 'First team' &&
    !!p.adaptation && p.adaptation.country === s.clubs[p.clubId]?.country;
}

/** A support conversation is independent of tactical promises and normal talks. */
export function integrationMeetingCooldown(p: Player, date: string): number {
  const last = p.adaptation?.meeting?.lastOn;
  if (!last || !dateValid(last) || !dateValid(date)) return 0;
  return Math.max(0, 14 - Math.floor((Date.parse(date) - Date.parse(last)) / DAY));
}

export function holdIntegrationMeeting(s: GameState, playerId: string): boolean {
  const p = s.players[playerId], date = dateOf(s);
  if (!p || !eligible(s,p) || !dateValid(date) || settlingLoad(p,date) <= 0 || integrationMeetingCooldown(p,date)) return false;
  const prior = p.adaptation!.meeting;
  p.adaptation!.meeting = { lastOn: date, bonusDays: Math.max(0, prior?.bonusDays ?? 0) + 2 };
  adjustPlayerTrust(s,p,2,date);
  return true;
}

type FeedbackMessage = Omit<InboxMessage,'id'|'date'|'unread'>;
const message = (p: Player, subject: string, body: string[]): FeedbackMessage => ({
  category: 'training', from: 'Assistant manager', subject, playerId: p.id, body,
  link: { screen: 'player', id: p.id, label: 'Player profile' },
});

/** Once per arrival/club, flag actionable missing support after two weeks.
 * Completion reports use the current or previous day's crossing so a meeting
 * that finishes settling after today's scheduled phase isn't missed.
 * No retroactive flood of messages when loading an old save. */
export function integrationFeedback(s: GameState, p: Player, date: string): FeedbackMessage | undefined {
  if (!eligible(s,p) || !dateValid(date)) return;
  const a = p.adaptation!, joined = Date.parse(a.joinedOn), now = Date.parse(date);
  if (!Number.isFinite(joined) || now < joined) return;
  const prior: { clubId: string; advisedOn?: string; settledOn?: string } = a.feedback?.clubId === p.clubId ? a.feedback : { clubId: p.clubId };
  const load = settlingLoad(p,date);
  if (load <= 0) {
    if (prior.settledOn) return;
    const previous = new Date(now - 2 * DAY).toISOString().slice(0,10);
    const yesterday = new Date(now - DAY).toISOString().slice(0,10);
    if (settlingLoad(p,previous) <= 0 && settlingLoad(p,yesterday) <= 0) return;
    a.feedback = { ...prior, settledOn: date };
    return message(p,`${p.name} has settled in`, ['The player has completed their international settling-in period.', 'Language learning can continue independently of adaptation.']);
  }
  if (prior.advisedOn || now - joined < 14 * DAY) return;
  const support = a.support, mentor = support?.mentorId && s.players[support.mentorId];
  const mentorMissing = !support || !mentor || mentor.clubId !== p.clubId || support.clubId !== p.clubId ||
    mentor.morale === 'low' || (support.lastOn !== date && Date.parse(date) - Date.parse(support.lastOn) !== DAY);
  const lang = workingLanguage(s.clubs[p.clubId]);
  const courseMissing = !!lang && communicationScore(p,lang) < 60 && !languageCourseDays(s,p,date);
  if (!mentorMissing && !courseMissing) return;
  const body: string[] = ['The player is still adapting to the club after two weeks.'];
  if (mentorMissing) body.push('Consider assigning an experienced integration mentor.');
  if (courseMissing) body.push('Consider enrolling the player in a language course if capacity permits.');
  a.feedback = { ...prior, advisedOn: date };
  return message(p,`Integration advice: ${p.name}`,body);
}

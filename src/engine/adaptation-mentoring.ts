import type { GameState, Player } from './types';
import { dateOf } from './windows';
import type { Mentoring } from './dynamics';
import { settlingLoad } from './player-adaptation';
import { teammateBond } from './dressing-room-influence';

function eligibleMentor(p: Player, date: string): boolean {
  return p.squad === 'First team' && p.age >= 26 && (p.attributes?.Leadership ?? 0) >= 12 &&
    p.morale !== 'low' && settlingLoad(p,date) === 0;
}

/** Manual requests are club-specific; the same veteran cannot be reserved twice. */
export function integrationMentorOptions(s: GameState, p: Player): Player[] {
  const date = dateOf(s);
  if (!s.experimentalIndependentRollover || p.clubId !== s.userClubId ||
      p.squad !== 'First team' || settlingLoad(p,date) <= 0) return [];
  const squad = Object.values(s.players).filter(q => q.clubId === p.clubId);
  const reserved = new Set(squad.filter(q => q.id !== p.id && settlingLoad(q,date) > 0 &&
    q.adaptation?.requestedMentor?.clubId === q.clubId).map(q => q.adaptation!.requestedMentor!.mentorId));
  return squad.filter(q => q.id !== p.id && !reserved.has(q.id) && eligibleMentor(q,date))
    .sort((a,b) => (b.attributes?.Leadership ?? 0)-(a.attributes?.Leadership ?? 0) || a.id.localeCompare(b.id));
}

export function setIntegrationMentor(s: GameState, playerId: string, mentorId?: string): boolean {
  const p = s.players[playerId], date = dateOf(s);
  if (!s.experimentalIndependentRollover || !p || p.clubId !== s.userClubId || !p.adaptation ||
      p.squad !== 'First team' || settlingLoad(p,date) <= 0) return false;
  if (!mentorId) { delete p.adaptation.requestedMentor; return true; }
  if (!integrationMentorOptions(s,p).some(q => q.id === mentorId)) return false;
  p.adaptation.requestedMentor = { clubId: p.clubId, mentorId };
  return true;
}

/** Experienced, settled squad members can welcome one newcomer each.
 * Manager integration requests get priority, followed by eligible youth mentoring pairs.
 * No nationality or language assumptions; no extra attribute increments. */
export function progressAdaptationMentoring(squad: readonly Player[], date: string, pairs: readonly Mentoring[] = []): void {
  if (!Number.isFinite(Date.parse(date))) return;
  const pupils = squad.filter(p => p.squad === 'First team' && settlingLoad(p, date) > 0);
  if (!pupils.length) return;
  const mentors = squad.filter(p => eligibleMentor(p,date));
  const busy = new Set(pupils.flatMap(p => {
    const support = p.adaptation?.support;
    return support && support.lastOn >= date && support.clubId === p.clubId && support.mentorId ? [support.mentorId] : [];
  }));
  const planned = new Map(pairs.map(pair => [pair.pupil, pair.mentor]));
  const requested = new Map<string,string>();
  for (const p of pupils) {
    const r = p.adaptation?.requestedMentor;
    if (r?.clubId === p.clubId && mentors.some(m => m.id === r.mentorId && m.clubId === p.clubId)) requested.set(p.id,r.mentorId);
  }
  const rank = (a: Player, b: Player) => Number(requested.has(b.id)) - Number(requested.has(a.id))
    || Number(planned.has(b.id)) - Number(planned.has(a.id))
    || a.adaptation!.joinedOn.localeCompare(b.adaptation!.joinedOn) || a.id.localeCompare(b.id);
  for (const p of [...pupils].sort(rank)) {
    const a = p.adaptation!, prior = a.support;
    if (prior && prior.lastOn >= date) {
      continue;
    }
    const eligible = mentors.filter(m => m.id !== p.id && m.clubId === p.clubId && !busy.has(m.id))
      .sort((x,y) => Number(y.id === requested.get(p.id)) - Number(x.id === requested.get(p.id))
        || Number(y.id === planned.get(p.id)) - Number(x.id === planned.get(p.id))
        || Number(y.id === prior?.mentorId) - Number(x.id === prior?.mentorId)
        || teammateBond(p,y) - teammateBond(p,x)
        || (y.attributes?.Leadership ?? 0) - (x.attributes?.Leadership ?? 0)
        || x.id.localeCompare(y.id));
    const mentor = eligible[0];
    if (mentor) busy.add(mentor.id);
    a.support = {
      bonusDays: Math.max(0, prior?.bonusDays ?? 0) + (mentor ? 0.5 : 0),
      lastOn: date, mentorId: mentor?.id, clubId: p.clubId,
    };
  }
}

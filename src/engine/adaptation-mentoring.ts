import type { Player } from './types';
import type { Mentoring } from './dynamics';
import { settlingLoad } from './player-adaptation';
import { teammateBond } from './dressing-room-influence';

/** Experienced, settled squad members can welcome one newcomer each.
 * Explicit youth mentoring pairs get first choice if still eligible.
 * No nationality or language assumptions; no extra attribute increments. */
export function progressAdaptationMentoring(squad: readonly Player[], date: string, pairs: readonly Mentoring[] = []): void {
  if (!Number.isFinite(Date.parse(date))) return;
  const pupils = squad.filter(p => p.squad === 'First team' && settlingLoad(p, date) > 0);
  if (!pupils.length) return;
  const mentors = squad.filter(p => p.squad === 'First team' && p.age >= 26 &&
    (p.attributes?.Leadership ?? 0) >= 12 && p.morale !== 'low' && settlingLoad(p, date) === 0);
  const busy = new Set(pupils.flatMap(p => {
    const support = p.adaptation?.support;
    return support && support.lastOn >= date && support.clubId === p.clubId && support.mentorId ? [support.mentorId] : [];
  }));
  const planned = new Map(pairs.map(pair => [pair.pupil, pair.mentor]));
  const rank = (a: Player, b: Player) => Number(planned.has(b.id)) - Number(planned.has(a.id))
    || a.adaptation!.joinedOn.localeCompare(b.adaptation!.joinedOn) || a.id.localeCompare(b.id);
  for (const p of [...pupils].sort(rank)) {
    const a = p.adaptation!, prior = a.support;
    if (prior && prior.lastOn >= date) {
      continue;
    }
    const eligible = mentors.filter(m => m.id !== p.id && m.clubId === p.clubId && !busy.has(m.id))
      .sort((x,y) => Number(y.id === planned.get(p.id)) - Number(x.id === planned.get(p.id))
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

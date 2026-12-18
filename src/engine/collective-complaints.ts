import { careerPersonality } from './career-personality';
import { teammateBond } from './dressing-room-influence';
import { managerSupport } from './manager-support';
import { adjustPlayerTrust, playerTrust } from './player-trust';
import type { GameState, Player } from './types';
import { dateOf } from './windows';

export type ComplaintResponse = 'listen' | 'explain' | 'captain';
export interface ComplaintRecord {
  clubId: string;
  alertDate: string;
  date: string;
  representativeId: string;
  response: ComplaintResponse;
  captainId?: string;
  improved: number;
  worsened: number;
  before: number;
  after: number;
}

const leadership = (p: Player) => p.attributes?.Leadership ?? 10;
const byInfluence = (a: Player, b: Player) => Number(!!b.captain) - Number(!!a.captain) ||
  leadership(b) - leadership(a) || b.age - a.age || a.id.localeCompare(b.id);

/** An unrest warning opens one representative meeting. The group is evaluated
 * from the current first team so a transferred or reconciled player cannot speak for it. */
export function pendingCollectiveComplaint(g: GameState) {
  const unrest = g.managerUnrest;
  if (!g.experimentalIndependentRollover || !unrest || unrest.clubId !== g.userClubId ||
      unrest.level === 'stable' || unrest.notifiedLevel === 'stable' || !unrest.lastAlertOn) return undefined;
  if (g.lastComplaintResponse?.clubId === g.userClubId && g.lastComplaintResponse.alertDate === unrest.lastAlertOn) return undefined;
  const today = dateOf(g);
  if (!Number.isFinite(Date.parse(today)) || today < unrest.lastAlertOn) return undefined;
  const support = managerSupport(g);
  if (support.level === 'stable') return undefined;
  const members = [...support.stances].filter(([, stance]) => stance === 'opposed').map(([id]) => g.players[id]).sort(byInfluence);
  const representative = members[0];
  if (!representative) return undefined;
  const captain = [...support.stances].filter(([id, stance]) => stance === 'supportive' && g.players[id].captain)
    .map(([id]) => g.players[id]).sort(byInfluence)[0];
  return { alertDate: unrest.lastAlertOn, members, representative, captain };
}

/** A meeting influences trust, not playing-time promises or dissatisfaction.
 * The captain route is strongest when the captain has real bonds with the group. */
export function complaintTrustDelta(p: Player, response: ComplaintResponse, captain?: Player): number {
  const professionalism = Math.max(1, Math.min(20, p.hidden?.professionalism ?? 10.5));
  if (response === 'listen') return 3 + 2 * (careerPersonality(p).loyalty - 1) / 19;
  if (response === 'explain') return professionalism >= 14 ? 5 : professionalism >= 10 ? 1 : -4;
  return captain ? 1 + 6 * teammateBond(p,captain) : 0;
}

/** Revalidate the alert identity and current club before mutating the live draft. */
export function respondToCollectiveComplaint(g: GameState, alertDate: string, response: ComplaintResponse): boolean {
  const complaint = pendingCollectiveComplaint(g);
  if (!complaint || complaint.alertDate !== alertDate ||
      !(['listen','explain','captain'] as const).includes(response) ||
      (response === 'captain' && !complaint.captain)) return false;
  const date = dateOf(g);
  let before = 0, after = 0, improved = 0, worsened = 0;
  for (const p of complaint.members) {
    const old = playerTrust(g,p.id);
    adjustPlayerTrust(g,p,complaintTrustDelta(p,response,complaint.captain),date);
    const next = playerTrust(g,p.id);
    before += old;
    after += next;
    if (next > old) improved++;
    if (next < old) worsened++;
  }
  g.lastComplaintResponse = {
    clubId: g.userClubId, alertDate, date, representativeId: complaint.representative.id,
    response, ...(response === 'captain' ? { captainId: complaint.captain!.id } : {}),
    improved, worsened, before: before / complaint.members.length, after: after / complaint.members.length,
  };
  return true;
}

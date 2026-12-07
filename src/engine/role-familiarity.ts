import { trainingLearningFactor } from './training-load';
import type { GameState, Player } from './types';
import { ROLE_BY_ID, fixRoles, type SlotRole } from './roles';
import { fitFor, slotsOf } from './match';
export type RoleKnowledge = NonNullable<Player['roleKnowledge']>;
export function roleKnowledge(p: Player): RoleKnowledge | undefined {
  return p.roleKnowledge?.clubId === p.clubId ? p.roleKnowledge : undefined;
}
export function learnedRoleFactor(k: RoleKnowledge | undefined, r: SlotRole): number {
  const value = 0.6 * (k?.roles[r.role] ?? 50) + 0.4 * (k?.duties[r.role + ':' + r.duty] ?? 50);
  return 1 + Math.max(-50, Math.min(50, value - 50)) * 0.0002;
}
export function learnRole(p: Player, r: SlotRole, gain: number) {
  if (!(gain > 0) || !ROLE_BY_ID[r.role]?.duties.includes(r.duty)) return;
  const k = roleKnowledge(p) ?? { clubId: p.clubId, roles: {}, duties: {} };
  const key = r.role + ':' + r.duty;
  k.roles[r.role] = Math.min(100, (k.roles[r.role] ?? 50) + gain);
  k.duties[key] = Math.min(100, (k.duties[key] ?? 50) + gain);
  p.roleKnowledge = k;
}
export function roleTrainingWeek(s: GameState, squad: Player[]) {
  const count = Object.values(s.training.week).flat().filter(x => x === 'tactical').length;
  const gain = Math.min(4, count) * ({low:0.8,normal:1,high:1.2}[s.training.intensity]);
  if (!gain) return;
  const roles = fixRoles(s.formation, s.roles), slots = slotsOf(s.formation);
  for (const p of squad) {
    if (p.clubId !== s.userClubId || p.squad !== 'First team' || p.injuredFor > 0) continue;
    const focus = s.training.focus[p.id];
    const explicit = focus?.startsWith('role:') ? ROLE_BY_ID[focus.slice(5)] : undefined;
    const candidates = slots.map((slot,i)=>({r:roles[i],fit:fitFor(p,slot)})).filter(x => x.fit >= 0.9 && (!explicit || x.r.role === explicit.id)).sort((a,b)=>b.fit-a.fit);
    const selected = candidates[0];
    const readiness = 0.5 + Math.max(0, Math.min(100,p.condition ?? 100))/200;
    if (selected) learnRole(p, selected.r, gain * readiness * trainingLearningFactor(s.training,p));
    else if (explicit && explicit.slots.some(slot => fitFor(p,slot as Parameters<typeof fitFor>[1]) >= 0.9)) {
      // A focused role outside the current formation learns the role, not an invented duty.
      const k = roleKnowledge(p) ?? { clubId:p.clubId,roles:{},duties:{} };
      k.roles[explicit.id] = Math.min(100,(k.roles[explicit.id] ?? 50)+gain*readiness*trainingLearningFactor(s.training,p));
      p.roleKnowledge=k;
    }
  }
}

import { shapeMap, type Formation } from './match';
import { fixRoles, type SlotRole } from './roles';

export type RolePhase = 'attack' | 'defence';
export interface PhaseRolePlan { attRoles?: SlotRole[]; defRoles?: SlotRole[] }
export interface PhaseRoleSource extends PhaseRolePlan { formation: Formation; attFormation?: Formation; defFormation?: Formation; roles?: SlotRole[] }
export const phaseFormation = (s: PhaseRoleSource, phase: RolePhase) => (phase === 'attack' ? s.attFormation : s.defFormation) ?? s.formation;
export const phaseRoleField = (phase: RolePhase) => phase === 'attack' ? 'attRoles' : 'defRoles';
/** Phase roles are stored in the target shape's slot order, not in shirt-number or XI order. */
export function inheritedPhaseRoles(s: PhaseRoleSource, phase: RolePhase): SlotRole[] {
  const target=phaseFormation(s,phase), map=shapeMap(s.formation,target), base=fixRoles(s.formation,s.roles);
  const mapped: SlotRole[]=[];
  map.forEach((j,i)=>{mapped[j]=base[i];});
  return fixRoles(target,mapped);
}
export function phaseRolePlan(s: PhaseRoleSource, phase: RolePhase): SlotRole[] {
  const plan=s[phaseRoleField(phase)];
  return plan ? fixRoles(phaseFormation(s,phase),plan) : inheritedPhaseRoles(s,phase);
}
/** Convert phase-slot roles back into the base XI's index order for simulation or the tactical board. */
export function phaseRolesInXiOrder(s: PhaseRoleSource, phase: RolePhase): SlotRole[] {
  const plan=phaseRolePlan(s,phase);
  return shapeMap(s.formation,phaseFormation(s,phase)).map(j=>plan[j]);
}
export function phaseRoleAt(s: PhaseRoleSource, phase: RolePhase, baseIndex: number): SlotRole | undefined {
  const plan=s[phaseRoleField(phase)];
  return plan ? plan[shapeMap(s.formation,phaseFormation(s,phase))[baseIndex]] : s.roles?.[baseIndex];
}
export function normalizedPhasePlans(s: PhaseRoleSource): PhaseRolePlan {
  return {
    ...(s.attRoles ? {attRoles:fixRoles(phaseFormation(s,'attack'),s.attRoles)} : {}),
    ...(s.defRoles ? {defRoles:fixRoles(phaseFormation(s,'defence'),s.defRoles)} : {}),
  };
}

import {attackingShare} from './movement-training';
import {phaseFormation,phaseRolePlan} from './phase-roles';
import {shapeMap} from './match';
import { trainingLearningFactor } from './training-load';
import type { GameState, Player } from './types';
import { ROLE_BY_ID, type SlotRole } from './roles';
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
export function roleTrainingWeek(s:GameState,squad:Player[],fraction=1){
  const count=Object.values(s.training.week).flat().filter(x=>x==='tactical').length;
  const gain=Math.min(4,count)*({low:.8,normal:1,high:1.2}[s.training.intensity])*Math.max(0,Math.min(1,fraction));
  if(!gain)return;
  const active=s.tactics?.slots[s.tactics.active],source={formation:s.formation,attFormation:s.attFormation,defFormation:s.defFormation,roles:s.roles,attRoles:active?.attRoles,defRoles:active?.defRoles};
  const share=attackingShare(s),plans=(['attack','defence'] as const).map(phase=>{
    const formation=phaseFormation(source,phase);
    return {phase,roles:phaseRolePlan(source,phase),slots:slotsOf(formation),map:shapeMap(s.formation,formation),share:phase==='attack'?share:1-share};
  });
  for(const p of squad){
    if(p.clubId!==s.userClubId||p.squad!=='First team'||p.injuredFor>0)continue;
    const focus=s.training.focus[p.id],explicit=focus?.startsWith('role:')?ROLE_BY_ID[focus.slice(5)]:undefined;
    const baseIndex=s.lineup?.indexOf(p.id)??-1;
    const readiness=.5+Math.max(0,Math.min(100,p.condition??100))/200,points=gain*readiness*trainingLearningFactor(s.training,p);
    for(const plan of plans){
      const assigned=baseIndex>=0?plan.map[baseIndex]:undefined;
      const candidates=plan.slots.map((slot,i)=>({r:plan.roles[i],fit:fitFor(p,slot),assigned:i===assigned})).filter(x=>x.fit>=.9&&(!explicit||x.r.role===explicit.id)).sort((a,b)=>Number(b.assigned)-Number(a.assigned)||b.fit-a.fit);
      const selected=candidates[0],amount=points*plan.share;
      if(selected)learnRole(p,selected.r,amount);
      else if(explicit&&explicit.slots.some(slot=>fitFor(p,slot as Parameters<typeof fitFor>[1])>=.9)){
        const k=roleKnowledge(p)??{clubId:p.clubId,roles:{},duties:{}};
        k.roles[explicit.id]=Math.min(100,(k.roles[explicit.id]??50)+amount);p.roleKnowledge=k;
      }
    }
  }
}

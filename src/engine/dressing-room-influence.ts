import { careerPersonality } from './career-personality';
import type { Player } from './types';

/** Snapshot teammate influence before any player is updated, avoiding order-dependent morale. */
export function dressingRoomInfluence(squad: readonly Player[], year?: number): Map<string, number> {
  const rows = squad.map(p => {
    const leadership = Math.max(1, Math.min(20, p.attributes?.Leadership ?? 10));
    const weight = p.age >= 23 && leadership >= 16 ? 3 : 1;
    const mood = p.morale === 'high' ? 1 : p.morale === 'low' ? -1 : 0;
    const concern = Math.max(0, Math.min(100, p.dailyDissatisfaction?.score ?? 0));
    return { id: p.id, weight, signal: Math.max(-1, mood - Math.max(0, concern - 50) / 100) };
  });
  const weight = rows.reduce((sum, r) => sum + r.weight, 0);
  const signal = rows.reduce((sum, r) => sum + r.weight * r.signal, 0);
  if (year === undefined) return new Map(rows.map(r => [r.id, weight > r.weight ? 0.12 * (signal - r.weight * r.signal) / (weight - r.weight) : 0]));
  const groups = new Map<string, string>();
  for (const group of socialGroups(squad)) if (group.kind !== 'isolated') for (const id of group.members) groups.set(id, group.leaderId);
  return new Map(rows.map((r,i) => {
    let total = 0, mood = 0;
    rows.forEach((q,j) => {
      if (i === j) return;
      const w = q.weight * (1 + teammateAffinity(squad[i], squad[j], year) + 0.5 * teammateBond(squad[i], squad[j]) + (groups.has(r.id) && groups.get(r.id) === groups.get(q.id) ? 0.25 : 0));
      total += w; mood += w * Math.max(-1, q.signal - 0.5 * teammateConflict(squad[i], squad[j]));
    });
    return [r.id, total ? 0.12 * mood / total : 0];
  }));
}

/** Affinity is derived from current teammates, not persisted as a friendship history. */
export function teammateAffinity(a: Player, b: Player, year: number): number {
  if (a.id === b.id || a.clubId !== b.clubId) return 0;
  const nationality = a.nationality && a.nationality === b.nationality ? 0.4 : 0;
  const age = Math.abs(a.age - b.age) <= 3 ? 0.25 : 0;
  const tenure = a.joined !== undefined && b.joined !== undefined ? Math.max(0, Math.min(3, year - Math.max(a.joined,b.joined))) / 3 * 0.35 : 0;
  return nationality + age + tenure;
}

/** Current-club bonds only; departed teammates are pruned on the next daily update. */
export function teammateBond(a: Player, b: Player): number {
  if (a.id === b.id || a.clubId !== b.clubId || a.teammateBonds?.clubId !== a.clubId || b.teammateBonds?.clubId !== b.clubId) return 0;
  return Math.max(0, Math.min(1, Math.min(a.teammateBonds.scores[b.id] ?? 0, b.teammateBonds.scores[a.id] ?? 0) / 100));
}
export function progressTeammateBonds(squad: readonly Player[], date: string, year: number): void {
  const next = new Map<string, Record<string, number>>();
  for (const p of squad) next.set(p.id, {});
  for (let i=0;i<squad.length;i++) for (let j=i+1;j<squad.length;j++) {
    const a=squad[i], b=squad[j];
    if (a.clubId !== b.clubId) continue;
    const prior=teammateBond(a,b)*100;
    const affinity=teammateAffinity(a,b,year);
    const delta=0.1+0.5*affinity-(a.morale==='low' && b.morale==='low' ? 0.4 : 0)-0.6*teammateConflict(a,b);
    const already=(a.teammateBonds?.clubId===a.clubId && a.teammateBonds.date>=date)||(b.teammateBonds?.clubId===b.clubId && b.teammateBonds.date>=date);
    const score=Math.max(0,Math.min(100,prior+(already?0:delta)));
    next.get(a.id)![b.id]=score; next.get(b.id)![a.id]=score;
  }
  for (const p of squad) {
    if (p.teammateBonds?.clubId===p.clubId && p.teammateBonds.date>=date) continue;
    p.teammateBonds={clubId:p.clubId,date,scores:next.get(p.id)!};
  }
}

export interface SocialGroup { kind: 'core' | 'secondary' | 'isolated'; leaderId: string; members: string[] }
/** Deterministic complete-link groups: every member has a strong bond with every other member. */
export function socialGroups(squad: readonly Player[]): SocialGroup[] {
  const remaining = [...squad].sort((a,b) => (b.attributes?.Leadership ?? 10)-(a.attributes?.Leadership ?? 10) || b.age-a.age || a.id.localeCompare(b.id));
  const groups: SocialGroup[] = [];
  while (remaining.length) {
    const leader = remaining.shift()!;
    const members = [leader];
    for (let i=0;i<remaining.length;) {
      const candidate=remaining[i];
      if (members.every(p => teammateBond(p,candidate)>=0.6)) { members.push(candidate); remaining.splice(i,1); }
      else i++;
    }
    groups.push({kind:members.length===1?'isolated':'secondary',leaderId:leader.id,members:members.map(p=>p.id)});
  }
  groups.sort((a,b)=>b.members.length-a.members.length || a.leaderId.localeCompare(b.leaderId));
  if (groups[0]?.members.length>=3) groups[0].kind='core';
  return groups;
}

/** Rivalry pressure is derived from current circumstances; no random incidents. */
export function teammateConflict(a: Player, b: Player): number {
  if (a.id===b.id || a.clubId!==b.clubId || a.injuredFor>0 || b.injuredFor>0) return 0;
  const ambitionA=careerPersonality(a).ambition, ambitionB=careerPersonality(b).ambition;
  const concern=Math.max(a.dailyDissatisfaction?.score ?? 0,b.dailyDissatisfaction?.score ?? 0);
  const rivalry=a.pos===b.pos && Math.abs(a.ability-b.ability)<=10 && Math.min(ambitionA,ambitionB)>=14 && concern>=50 ? 0.6 : 0;
  const professionalismGap=Math.abs((a.hidden?.professionalism ?? 10.5)-(b.hidden?.professionalism ?? 10.5));
  const clash=professionalismGap>=10 && (a.morale==='low' || b.morale==='low') ? 0.4 : 0;
  return (rivalry+clash)*(1-0.5*teammateBond(a,b));
}

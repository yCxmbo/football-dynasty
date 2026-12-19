import type { Player, RetiredPlayerArchive, IndependentPlayerSeasonStats } from './types';
import type { StaffRole } from './staff';
import { clubLegacyStats } from './club-legacy';
import { legendRole } from './legends';

export type PostCareerPath =
  | {kind:'staff'; clubId:string; role:StaffRole; rating:number; availableOn:string; clubApps:number}
  | {kind:'manager'; clubId:string; managerId:string};
export type RetirementPlan = Exclude<PostCareerPath,{kind:'manager'}> |
  {kind:'manager'; clubId:string; rep:number; rating:number};

export function retirementClubHistory(rows: readonly IndependentPlayerSeasonStats[]) {
  return [...new Set(rows.map(r=>r.clubId))].flatMap(clubId=>{
    const stats=clubLegacyStats(rows,clubId);
    return stats ? [{clubId,...stats}] : [];
  }).sort((a,b)=>b.score-a.score || b.apps-a.apps || a.clubId.localeCompare(b.clubId));
}

/** Distinct post-playing careers; rely on recorded independent appearances
 * and attributes from the moment of retirement, not overlapping legacy totals. */
export function chooseRetirementPath(p:Player, archive:RetiredPlayerArchive):RetirementPlan | undefined {
  const clubs=retirementClubHistory(archive.independentCareer);
  const best=clubs[0];
  if (!best || p.age<30) return undefined;
  const total=clubs.reduce((n,c)=>n+c.apps,0), leader=p.attributes.Leadership ?? 10;
  if (leader>=17 && total>=250) {
    return {kind:'manager',clubId:best.clubId,
      rep:Math.max(25,Math.min(80,Math.round(p.ability/2.2+(p.awards?.length ?? 0)*3))),
      rating:Math.max(6,Math.min(16,Math.round(leader*0.7+(p.attributes.Decisions ?? 10)*0.2)))};
  }
  const legend=clubs.find(c=>c.apps>=100);
  if (!legend) return undefined;
  const {role,rating}=legendRole({name:p.name,nationality:p.nationality,clubId:legend.clubId,club:legend.clubId,
    apps:legend.apps,goals:legend.goals,retired:Number(archive.retiredOn.slice(0,4)),attrs:p.attributes,awards:p.awards?.length ?? 0});
  return {kind:'staff',clubId:legend.clubId,clubApps:legend.apps,role,rating,
    availableOn:new Date(Date.parse(archive.retiredOn)+365*86_400_000).toISOString().slice(0,10)};
}

import type { Player, PlayerRating } from './types';
import { ROLE, slotsOf, type Formation } from './match';
export type PartnershipMap = NonNullable<Player['partnerships']>['minutes'];
export function partnershipMap(p: Player): PartnershipMap | undefined {
  return p.partnerships?.clubId === p.clubId ? p.partnerships.minutes : undefined;
}
export function sharedMinutes(a: PlayerRating,b: PlayerRating): number {
  const startA = a.subbedOn ?? 0, startB = b.subbedOn ?? 0;
  return Math.max(0,Math.min(90,startA+a.minutes,startB+b.minutes)-Math.max(startA,startB));
}
export function learnPartnerships(players: Record<string,Player>, ratings: PlayerRating[], clubId: string) {
  const valid = ratings.filter(r=>r.minutes>0 && players[r.playerId]?.clubId===clubId);
  for (const r of valid) {
    const p=players[r.playerId];
    const minutes=partnershipMap(p) ?? {};
    // Bound storage to current teammates, so transfers cannot grow save files indefinitely.
    for (const id of Object.keys(minutes)) if (players[id]?.clubId!==clubId || id===p.id) delete minutes[id];
    p.partnerships={clubId,minutes};
    for (const other of valid) {
      if (other.playerId===p.id) continue;
      const overlap=sharedMinutes(r,other);
      if(overlap>0) minutes[other.playerId]=Math.min(900,(minutes[other.playerId]??0)+overlap);
    }
  }
}
export function unitCohesion(formation: Formation, xi: Array<string|null>, maps: Record<string, PartnershipMap | undefined>) {
  const slots=slotsOf(formation);
  const groups=['def','mid','att'].map(unit=>xi.filter((id,i)=>id && (ROLE[slots[i]]===unit || (unit==='def'&&ROLE[slots[i]]==='gk'))) as string[]);
  const score=(ids:string[])=>{
    let sum=0,count=0;
    for(let i=0;i<ids.length;i++) for(let j=i+1;j<ids.length;j++){
      sum+=Math.min(maps[ids[i]]?.[ids[j]]??0,maps[ids[j]]?.[ids[i]]??0)/900;
      count++;
    }
    return count?Math.max(0,Math.min(1,sum/count)):0;
  };
  const [defence,midfield,attack]=groups.map(score);
  return {defence,midfield,attack};
}

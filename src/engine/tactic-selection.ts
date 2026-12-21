import { available, fitFor, shapeMap, slotsOf, type Formation } from './match';
import type { Player } from './types';

export const MAX_TACTIC_BENCH=12;
/** Preserve intentional positions (including temporarily unavailable players), but never retain
 * departed players, youth team players or duplicate IDs in a saved XI. Fill only the holes. */
export function repairTacticXi(formation:Formation, ids:readonly string[], squad:readonly Player[]):string[]{
  const pool=squad.filter(p=>p.squad==='First team');
  const byId=new Map(pool.map(p=>[p.id,p]));
  const slots=slotsOf(formation), used=new Set<string>();
  const xi=slots.map((_,i)=>{
    const id=ids[i];
    if(!id||!byId.has(id)||used.has(id))return '';
    used.add(id);return id;
  });
  return xi.map((id,i)=>{
    if(id)return id;
    const options=pool.filter(p=>!used.has(p.id)).sort((a,b)=>Number(available(b))-Number(available(a))||b.ability*fitFor(b,slots[i])-a.ability*fitFor(a,slots[i]));
    const replacement=options[0]?.id??'';
    if(replacement)used.add(replacement);
    return replacement;
  });
}
export function remapTacticXi(from:Formation,to:Formation,ids:readonly string[]):string[]{
  const out=new Array<string>(slotsOf(to).length).fill('');
  shapeMap(from,to).forEach((j,i)=>{out[j]=ids[i]??'';});
  return out;
}
/** The order of preferences is meaningful. Temporary injuries do not erase a preference. */
export function cleanBenchPreferences(ids:readonly string[],squad:readonly Player[],xi:readonly string[]):string[]{
  const valid=new Set(squad.filter(p=>p.squad==='First team').map(p=>p.id)),starting=new Set(xi);
  return [...new Set(ids)].filter(id=>valid.has(id)&&!starting.has(id)).slice(0,MAX_TACTIC_BENCH);
}
export function orderedBench(squad:readonly Player[],xi:readonly string[],preferred:readonly string[]):Player[]{
  const starters=new Set(xi),priority=new Map(preferred.map((id,i)=>[id,i]));
  return squad.filter(p=>p.squad==='First team'&&available(p)&&!starters.has(p.id)).sort((a,b)=>(priority.get(a.id)??MAX_TACTIC_BENCH)-(priority.get(b.id)??MAX_TACTIC_BENCH)||b.ability-a.ability);
}

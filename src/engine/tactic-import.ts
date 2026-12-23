import {automationFormations} from './tactical-automation';
import {customShape,type Formation} from './match';
import {MAX_TACTICS,MAX_CUSTOM_FORMATIONS,tacticsOf} from './tactics';
import type {GameState} from './types';
import {uniqueShareName} from './share-format';
import {readTactic,type PortableTactic} from './tactic-share';

const newShapes=(s:GameState,p:PortableTactic)=>[...new Set([p.formation,p.attFormation,p.defFormation,...automationFormations(p.automation)].filter((f):f is Formation=>!!f&&!!customShape(f)))].filter(f=>!s.tactics?.customFormations?.includes(f));
export function canImportTactic(s:GameState,p:PortableTactic):boolean{
  return (s.tactics?.slots.length??3)<MAX_TACTICS&&(s.tactics?.customFormations?.length??0)+newShapes(s,p).length<=MAX_CUSTOM_FORMATIONS;
}
/** Import is additive, atomic on invalid/capacity failure, and never switches the active tactic. */
export function importTactic(s:GameState,text:string):boolean{
  const p=readTactic(text);
  if(!p||!canImportTactic(s,p))return false;
  const ts=tacticsOf(s),shapes=newShapes(s,p);
  ts.customFormations=[...(ts.customFormations??[]),...shapes];
  ts.slots.push({...p,...(p.automation?{automation:{...p.automation,enabled:false}}:{}),name:uniqueShareName(p.name,ts.slots.map(t=>t.name),24),fam:30});
  return true;
}

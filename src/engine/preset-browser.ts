import { presetTactic, type StylePreset } from './tactics';
import { ROLE_BY_ID } from './roles';
import type { PresetAssessment } from './preset-suitability';
export const CATEGORIES = ['Balanced','Pressing','Possession','Counterattack','Direct','Wide','Defensive'] as const;
export type PresetCategory = typeof CATEGORIES[number];
const categories: Record<string,PresetCategory> = { balanced:'Balanced',press:'Pressing',gegenpress:'Pressing',possession:'Possession','tiki-taka':'Possession','vertical-tiki':'Possession','total-football':'Possession',counter:'Counterattack','fluid-counter':'Counterattack',direct:'Direct','route-one':'Direct',wings:'Wide',block:'Defensive',catenaccio:'Defensive' };
export function presetCategory(p:StylePreset):PresetCategory { return categories[p.id] ?? 'Balanced'; }
export function presetRequirements(p:StylePreset):string[] {
  const t=presetTactic(p), counts:Record<string,number>={};
  for(const r of t.roles.slice(1)) for(const key of ROLE_BY_ID[r.role]?.keys??[]) counts[key]=(counts[key]??0)+1;
  if(t.instr.press==='high'||t.instr.onLoss==='counterpress') for(const key of ['Stamina','Work Rate']) counts[key]=(counts[key]??0)+3;
  return Object.keys(counts).sort((a,b)=>counts[b]-counts[a]||a.localeCompare(b)).slice(0,5);
}
export function browsePresets(items:PresetAssessment[],category:PresetCategory|'All',query:string,sort:'fit'|'name'):PresetAssessment[] {
  const q=query.trim().toLowerCase();
  return items.filter(a=>(category==='All'||presetCategory(a.preset)===category)&&(!q||[a.preset.name,a.preset.formation,a.preset.desc,presetCategory(a.preset)].some(v=>v.toLowerCase().includes(q))))
    .sort((a,b)=>sort==='fit'?b.score-a.score||a.preset.name.localeCompare(b.preset.name):a.preset.name.localeCompare(b.preset.name));
}

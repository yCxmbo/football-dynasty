import type { GameState, Player } from './types';
import { available, fitFor, pickLineup, shapeMap, slotsOf } from './match';
import { roleStars } from './roles';
import { formationFamiliarity, presetTactic, STYLE_PRESETS, type StylePreset } from './tactics';
const clamp = (n:number) => Math.max(0,Math.min(100,n));
export interface PresetAssessment { preset: StylePreset; score: number; position: number; roles: number; readiness: number; familiarity: number; depth: number; xi: string[] }
export function assessPreset(s: GameState, squad: Player[], preset: StylePreset): PresetAssessment {
  const t = presetTactic(preset), slots = slotsOf(t.formation);
  const pool = squad.filter(p=>p.clubId===s.userClubId && p.squad==='First team' && available(p));
  const byId = new Map(pool.map(p=>[p.id,p]));
  const xi=pickLineup(pool,t.formation), starters=new Set(xi);
  const phases=[...new Set([t.formation,t.attFormation??t.formation,t.defFormation??t.formation])];
  const maps=phases.map(f=>({slots:slotsOf(f), map:f===t.formation?slots.map((_,i)=>i):shapeMap(t.formation,f)}));
  let position=0, roles=0, readiness=0, depth=0;
  const demand=(t.instr.press==='high'?0.4:0)+(t.instr.tempo==='fast'?0.2:0)+(t.instr.onLoss==='counterpress'?0.2:0);
  for(let i=0;i<slots.length;i++){
    const p=byId.get(xi[i]);
    if(p){
      position+=maps.reduce((n,m)=>n+fitFor(p,m.slots[m.map[i]]??slots[i]),0)/maps.length;
      roles+=roleStars(p,t.roles[i].role)/5;
      const physical=clamp(((p.attributes.Stamina??10)+(p.attributes['Work Rate']??10))*2.5);
      readiness+=clamp((p.condition??100)*(1-demand)+physical*demand)*(1-Math.max(0,Math.min(100,p.trainingFatigue??0))*0.003);
    }
    // Reserve coverage is positional; one versatile reserve can cover multiple slots.
    depth+=pool.some(q=>!starters.has(q.id)&&fitFor(q,slots[i])>=0.9)?1:0;
  }
  const n=slots.length;
  position=clamp(position/n*100);roles=clamp(roles/n*100);readiness=clamp(readiness/n);depth=depth/n*100;
  const familiarity=phases.reduce((sum,f)=>sum+formationFamiliarity(s,f),0)/phases.length;
  const score=Math.round(clamp(position*.35+roles*.25+readiness*.20+familiarity*.10+depth*.10));
  return {preset,score,position,roles,readiness,familiarity,depth,xi};
}
export function recommendPresets(s:GameState,squad:Player[]):PresetAssessment[]{
  return STYLE_PRESETS.map(p=>assessPreset(s,squad,p)).sort((a,b)=>b.score-a.score||b.position-a.position||a.preset.id.localeCompare(b.preset.id));
}

import { withDefaults, instructionEffects, type Instructions } from './instructions';
import { assessPreset } from './preset-suitability';
import { presetTactic, STYLE_PRESETS } from './tactics';
import type { GameState, Player } from './types';
import type { CapabilityComparison, CapabilityId } from './opposition-capabilities';
import type { PlayerThreat } from './opposition-threats';
import type { OppReport } from './opposition';
export type RecommendationInput=Pick<OppReport,'capabilities'|'playerThreats'|'edges'|'tacticalIdentity'|'suggested'>;
export interface TacticalAdjustment {label:string;reason:string;change:Partial<Instructions>}
export function recommendAdjustments(r:RecommendationInput,current?:Partial<Instructions>):TacticalAdjustment[]{
  const mine=withDefaults(current), opp=r.tacticalIdentity?.opening;
  const edge=(id:CapabilityId)=>r.capabilities.find(c=>c.id===id)?.edge??0;
  const own=(id:CapabilityId)=>r.capabilities.find(c=>c.id===id)?.ours??10;
  const out:TacticalAdjustment[]=[];
  const add=(label:string,reason:string,change:Partial<Instructions>)=>{
    if((Object.keys(change) as (keyof Instructions)[]).some(k=>mine[k]!==change[k]))out.push({label,reason,change});
  };
  const protect=r.edges.defence<=-8||edge('transition')<=-2||r.playerThreats.some(p=>p.threats.some(t=>t.id==='pace'&&t.score>=17));
  if(protect)add('Protect space behind the defence','Their attack or quick runners present a significant threat. A deeper line sacrifices territory for cover.',{mentality:'cautious',line:'deep',offside:'off',overlap:'hold'});
  else if(r.edges.attack>=8&&r.edges.midfield>=0)add('Take the initiative','Your attacking and midfield units have the advantage, but advancing players increases exposure.',{mentality:'positive'});
  if(opp?.press==='high'||opp?.block==='high'){
    if(edge('resistance')<1)add('Bypass the high press','Your buildup is not clearly stronger than theirs. Direct passing reduces exposure to pressure but may cost possession.',{passing:'direct',distribution:'long'});
  }
  if(opp?.line==='high'&&own('transition')>=12)add('Attack space behind their line','Your runners can exploit the predicted high line. Quick attacks can increase fatigue and turnovers.',{onWin:'counter',passing:'direct',tempo:own('endurance')>=12?'fast':'normal'});
  if(opp?.width==='narrow'&&own('width')>=12)add('Stretch their narrow shape','Your wide players can attack the exposed flanks, at the expense of central control.',{width:'wide',approach:'flanks'});
  else if(opp?.width==='wide'&&edge('control')>=1)add('Play through the middle','Your midfield advantage can exploit the wider opposition shape.',{approach:'middle'});
  if(opp?.block==='low')add('Vary attacks against the low block','Patient buildup is less effective against a deep block in the current match model.',{finalThird:'shoot',...(edge('aerial')>=1?{crossing:'high' as const}:{})});
  if(opp?.onWin==='counter')add('Limit counterattacking exposure','Keep support players back and recover defensive shape.',{overlap:'hold',onLoss:own('endurance')>=14&&!protect?'counterpress':'regroup'});
  if(opp?.approach==='flanks')add('Cover wide attacks','Their predicted approach emphasizes the wings; wider defensive coverage leaves more central space.',{defWidth:'wide'});
  if(r.playerThreats.some(p=>p.pressCandidate)&&own('endurance')>=14&&!protect&&opp?.onWin!=='counter')add('Pressure vulnerable buildup','Their predicted XI includes weak press resistance and your team has the physical capacity to press.',{press:'high',block:'high'});
  else if(own('endurance')<11)add('Conserve energy','Your estimated endurance is low; reduce pressing demands.',{press:'medium',tempo:'normal',onLoss:'regroup'});
  return out;
}
export function combinedAdjustments(items:TacticalAdjustment[]):Partial<Instructions>{
  // First recommendation wins any conflicting setting; protection is evaluated first.
  return Object.assign({},...items.slice().reverse().map(x=>x.change));
}
export function rankMatchPresets(s:GameState,squad:Player[],r:RecommendationInput){
  const opp=r.tacticalIdentity?.opening;
  const safety=r.edges.defence<=-8||r.capabilities.some(c=>c.id==='transition'&&(c.edge??0)<=-2);
  return STYLE_PRESETS.map(p=>{
    const fit=assessPreset(s,squad,p),t=presetTactic(p);
    const e=instructionEffects(t.instr,opp),o=instructionEffects(opp,t.instr);
    // A bounded instruction-only comparison; not a match prediction.
    const attack=e.atk/o.def,defence=e.def/o.atk,control=e.mid*e.oppMid**-1/(o.mid*o.oppMid**-1);
    const raw=(safety?.25:.4)*Math.log(attack)+(safety?.55:.35)*Math.log(defence)+.2*Math.log(control)-.10*Math.max(0,e.fatigue-1);
    const matchup=Math.max(0,Math.min(100,50+raw*200));
    return {preset:p,fit:fit.score,matchup,score:Math.round(fit.score*.75+matchup*.25),attack,defence,control,fatigue:e.fatigue};
  }).sort((a,b)=>b.score-a.score||b.fit-a.fit||a.preset.id.localeCompare(b.preset.id));
}

import TacticalSelect from './TacticalSelect';
import { useState } from 'react';
import { STYLE_PRESETS } from '../engine/tactics';
import { assessPreset } from '../engine/preset-suitability';
import { comparePresets } from '../engine/preset-comparison';
import type { GameState, Player } from '../engine/types';
import { tr } from '../i18n';
const metrics = [
  ['attack','Attack'],['defence','Defence'],['midfield','Midfield control'],['pressure','Opposition midfield strength'],
  ['fatigue','Fatigue demand'],['corners','Corner frequency'],['fouls','Foul frequency'],['tempo','Chance volatility'],
] as const;
const pct=(v:number)=>((v-1)*100>=0?'+':'')+((v-1)*100).toFixed(1)+'%';
export default function PresetComparison({g,squad}:{g:GameState;squad:Player[]}) {
  const [open,setOpen]=useState(false);
  const [a,setA]=useState('gegenpress'),[b,setB]=useState('tiki-taka'),[opp,setOpp]=useState('');
  const left=STYLE_PRESETS.find(p=>p.id===a)??STYLE_PRESETS[0],right=STYLE_PRESETS.find(p=>p.id===b)??STYLE_PRESETS[0];
  const opponent=STYLE_PRESETS.find(p=>p.id===opp);
  const comparison=open?comparePresets(left,right,opponent):undefined;
  const fits=open?[assessPreset(g,squad,left),assessPreset(g,squad,right)]:[];
  const options=STYLE_PRESETS.map(p=>({value:p.id,label:tr(p.name),detail:p.formation,formation:p.formation}));
  return <section className="pg-card">
    <div className="pg-row"><h2 className="pg-h">Compare tactical styles</h2><button type="button" className="pg-link" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?'Hide comparison':'Compare styles'}</button></div>
    {open&&comparison?<><div className="pg-row" style={{flexWrap:'wrap',gap:8}}>
      <TacticalSelect label={tr("First style")} value={a} options={options} onChange={setA}/>
      <TacticalSelect label={tr("Second style")} value={b} options={options} onChange={setB}/>
      <TacticalSelect label={tr("Opposition style")} value={opp} options={[{value:'',label:tr("Neutral instructions")},...options]} onChange={setOpp}/>
    </div>
    <p className="hm-note">Squad fit estimates use your available players. Engine modifiers compare instructions and role movement against the same opponent; they are not predicted results or full team strengths.</p>
    <div style={{overflowX:'auto'}}><table className="fd-mini"><thead><tr><th>Metric</th><th>{tr(left.name)}</th><th>{tr(right.name)}</th></tr></thead><tbody>
      <tr><td>Squad fit</td><td>{fits[0].score}%</td><td>{fits[1].score}%</td></tr>
      <tr><td>Starting shape</td><td>{left.formation}</td><td>{right.formation}</td></tr>
      <tr><td>Attacking shape</td><td>{left.attFormation??left.formation}</td><td>{right.attFormation??right.formation}</td></tr>
      <tr><td>Defensive shape</td><td>{left.defFormation??left.formation}</td><td>{right.defFormation??right.formation}</td></tr>
      {metrics.map(([key,label])=><tr key={key}><td>{label}</td><td>{pct(comparison.left[key])}</td><td>{pct(comparison.right[key])}</td></tr>)}
    </tbody></table></div><p className="hm-note">Lower fatigue, foul frequency and opposition midfield strength are generally preferable. Higher volatility is a trade-off, not a guaranteed advantage.</p>
    </>:null}
  </section>;
}

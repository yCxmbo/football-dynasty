import {useState} from 'react';
import {recommendAdjustments,combinedAdjustments,rankMatchPresets} from '../engine/opposition-recommendations';
import type {OppReport} from '../engine/opposition';
import {INSTRUCTION_OPTIONS,withDefaults} from '../engine/instructions';
import {applyPreset,squadOf} from '../engine/game';
import {saveActive} from '../engine/tactics';
import type {GameState} from '../engine/types';
export default function OppRecommendations({g,report,update,defaultOpen=false}:{defaultOpen?:boolean;g:GameState;report:OppReport;update?:(fn:(d:GameState)=>void)=>void}){
  const [open,setOpen]=useState(defaultOpen);
  const items=recommendAdjustments(report,g.instructions);
  const combined=combinedAdjustments(items);
  const current=withDefaults(g.instructions);
  const changes=Object.entries(combined).filter(([k,v])=>current[k as keyof typeof current]!==v);
  const ranked=open?rankMatchPresets(g,squadOf(g,g.userClubId),report):[];
  return <div className="opp__prep">
    <div className="pg-row"><h3 className="pg-h">Opponent-specific tactical recommendations</h3><button type="button" className="pg-link" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?'Hide plan':'Review plan'}</button></div>
    {open?<><p className="hm-note">Suggested formation: {report.suggested}. Review the proposed instructions and their trade-offs before editing the active tactic. These are estimates, not guaranteed improvements.</p>
    {items.length?items.map(item=><div key={item.label} className="tac-field"><strong>{item.label}</strong><p className="hm-note">{item.reason}</p><p className="hm-note">{Object.entries(item.change).map(([k,v])=>(INSTRUCTION_OPTIONS.find(o=>o.key===k)?.label??k)+': '+v).join(' · ')}</p>{update?<button type="button" className="pg-link" onClick={()=>{if(window.confirm('Apply this adjustment to your active tactic?'))update(d=>saveActive(d,{instr:item.change}));}}>Apply adjustment</button>:null}</div>):<p className="hm-note">No additional instruction changes recommended by the current rules.</p>}
    {changes.length>0?<div className="tac-field"><strong>Combined instruction plan</strong><p className="hm-note">Higher-priority recommendations take precedence when settings conflict.</p><div style={{overflowX:'auto'}}><table className="fd-mini"><thead><tr><th>Instruction</th><th>Current</th><th>Proposed</th></tr></thead><tbody>{changes.map(([k,v])=><tr key={k}><td>{INSTRUCTION_OPTIONS.find(o=>o.key===k)?.label??k}</td><td>{current[k as keyof typeof current]}</td><td>{v}</td></tr>)}</tbody></table></div>{update?<button type="button" className="pg-link" onClick={()=>{if(window.confirm('Apply the combined plan? Changed instructions reduce tactical familiarity.'))update(d=>saveActive(d,{instr:combined}));}}>Apply combined plan</button>:null}</div>:null}
    <h4>Recommended tactical styles</h4><p className="hm-note">Ranking combines 75% squad suitability and 25% estimated instruction matchup against the forecast opponent. It is not a win probability. Applying a preset replaces the active tactic.</p>
    <div style={{overflowX:'auto'}}><table className="fd-mini"><thead><tr><th>Style / formation</th><th>Squad fit</th><th>Matchup</th><th>Overall</th><th>Fatigue multiplier</th>{update?<th/>:null}</tr></thead><tbody>{ranked.slice(0,3).map(p=><tr key={p.preset.id}><td>{p.preset.name} · {p.preset.formation}</td><td>{p.fit}/100</td><td>{Math.round(p.matchup)}/100</td><td>{p.score}/100</td><td>{p.fatigue.toFixed(2)}×</td>{update?<td><button type="button" className="pg-link" onClick={()=>{if(window.confirm('Replace the active tactic with '+p.preset.name+'?'))update(d=>applyPreset(d,p.preset.id));}}>Apply style</button></td>:null}</tr>)}</tbody></table></div>
    </>:null}
  </div>;
}

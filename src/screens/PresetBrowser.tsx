import { useMemo, useState } from 'react';
import { browsePresets, CATEGORIES, presetCategory, presetRequirements, type PresetCategory } from '../engine/preset-browser';
import { recommendPresets } from '../engine/preset-suitability';
import { presetProfile } from '../engine/preset-comparison';
import { presetTactic, type StylePreset } from '../engine/tactics';
import { FORMATION_LAYOUT, slotsOf, type Formation } from '../engine/match';
import { ROLE_BY_ID } from '../engine/roles';
import { tr, trMsg } from '../i18n';
import type { GameState, Player } from '../engine/types';

function Shape({formation,label}:{formation:Formation;label:string}) {
  return <div style={{minWidth:0}}><span className="fd-label">{label} · {formation}</span>
    <svg viewBox="0 0 100 110" role="img" aria-label={label+' '+formation} style={{width:'100%',maxWidth:180,display:'block',margin:'6px auto'}}>
      <rect width="100" height="110" rx="5" fill="#123e34"/>
      <g stroke="#a5c7b8" strokeWidth=".5" fill="none"><rect x="4" y="4" width="92" height="102"/><path d="M4 55H96 M29 4V21H71V4 M29 106V89H71V106"/><circle cx="50" cy="55" r="13"/></g>
      {FORMATION_LAYOUT[formation].map(([x,y],i)=><circle key={i} cx={x} cy={y*1.1} r="3.6" fill={i===0?'#eab308':'#14b8a6'} stroke="#fff" strokeWidth=".5"/>)}
    </svg></div>;
}
export default function PresetBrowser({g,squad,onApply}:{g:GameState;squad:Player[];onApply:(p:StylePreset)=>void}) {
  const [open,setOpen]=useState(false),[category,setCategory]=useState<PresetCategory|'All'>('All'),[query,setQuery]=useState(''),[sort,setSort]=useState<'fit'|'name'>('fit'),[selected,setSelected]=useState('');
  const assessments=useMemo(()=>open?recommendPresets(g,squad):[],[g,squad,open]);
  const results=browsePresets(assessments,category,query,sort);
  const active=results.find(a=>a.preset.id===selected)??results[0];
  const p=active?.preset,t=p?presetTactic(p):undefined,profile=p?presetProfile(p):undefined;
  const effects=profile?Object.entries(profile).filter(([k])=>['attack','defence','midfield','pressure','fatigue'].includes(k)).map(([k,v])=>({key:k,delta:(v-1)*100,benefit:(k==='pressure'||k==='fatigue')?v<1:v>1})): [];
  return <section className="pg-card">
    <div className="pg-row"><h2 className="pg-h">Tactical style library</h2><button className="pg-link" type="button" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?'Close library':'Browse styles'}</button></div>
    {open?<><div className="pg-row" style={{flexWrap:'wrap',gap:8}}>
      <label className="tac-field"><span className="fd-label">Search styles</span><input className="fd-input" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Name or formation"/></label>
      <label className="tac-field"><span className="fd-label">Philosophy</span><select className="fd-input" value={category} onChange={e=>setCategory(e.target.value as PresetCategory|'All')}><option>All</option>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></label>
      <label className="tac-field"><span className="fd-label">Sort</span><select className="fd-input" value={sort} onChange={e=>setSort(e.target.value as 'fit'|'name')}><option value="fit">Squad fit</option><option value="name">Name</option></select></label>
    </div>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,180px),1fr))',gap:8,margin:'12px 0'}}>{results.map(a=><button type="button" key={a.preset.id} aria-pressed={p?.id===a.preset.id} className="fd-input" style={{textAlign:'left',height:'auto',padding:10,borderColor:p?.id===a.preset.id?'#14b8a6':undefined}} onClick={()=>setSelected(a.preset.id)}><strong>{tr(a.preset.name)}</strong><div className="hm-note">{presetCategory(a.preset)} · {a.preset.formation} · {a.score}% fit</div></button>)}</div>
    {!active||!p||!t?<p role="status">No styles match these filters.</p>:<div className="pg-stack">
      <h3 className="pg-h">{tr(p.name)} · {active.score}% squad fit</h3><p className="hm-note">{trMsg(p.desc)}</p>
      <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:8}}>
        <Shape formation={t.formation} label="Starting"/><Shape formation={t.attFormation??t.formation} label="In possession"/><Shape formation={t.defFormation??t.formation} label="Out of possession"/>
      </div>
      <p><strong>Key player attributes:</strong> {presetRequirements(p).join(' · ')}</p>
      <p className="hm-note">Neutral-opponent instruction and movement effects:</p>
      <div className="pg-row" style={{flexWrap:'wrap',gap:12}}>{effects.map(e=><span key={e.key} className={e.delta===0?'fd-muted':e.benefit?'pred-up':'pred-down'}>{e.key==='pressure'?'Opponent midfield':e.key}: {e.delta>=0?'+':''}{e.delta.toFixed(1)}%</span>)}</div>
      <div style={{overflowX:'auto'}}><table className="fd-mini"><thead><tr><th>Position</th><th>Role</th><th>Duty</th><th>Suggested player</th></tr></thead><tbody>{t.roles.map((r,i)=><tr key={i}><td>{slotsOf(t.formation)[i]}</td><td>{tr(ROLE_BY_ID[r.role]?.name??r.role)}</td><td>{r.duty}</td><td>{g.players[active.xi[i]]?.name??'—'}</td></tr>)}</tbody></table></div>
      <p className="hm-note">Preview only. Applying this style replaces the active saved tactic and reselects the lineup.</p><button type="button" className="fd-input" onClick={()=>onApply(p)}>Apply selected style</button>
    </div>}</>:null}
  </section>;
}

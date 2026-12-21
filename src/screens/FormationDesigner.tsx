import { useState } from 'react';
import { createCustomFormation, CUSTOM_POSITIONS, formationLabel, layoutOf, slotsOf, type Formation } from '../engine/match';
import TacticalSelect from './TacticalSelect';
import { tr } from '../i18n';

export default function FormationDesigner({base,onSave,onCancel}:{base:Formation;onSave:(f:Formation)=>void;onCancel:()=>void}) {
  const [name,setName]=useState((formationLabel(base)+' custom').slice(0,30));
  const [positions,setPositions]=useState(()=>[...slotsOf(base)]);
  const [layout,setLayout]=useState(()=>layoutOf(base).map(([x,y])=>[x,y] as [number,number]));
  const [selected,setSelected]=useState(1);
  const shape=createCustomFormation(name,positions,layout);
  const setPoint=(x:number,y:number)=>setLayout(prev=>prev.map((q,i)=>i===selected?([Math.max(5,Math.min(95,Math.round(x))),Math.max(5,Math.min(95,Math.round(y)))] as [number,number]):q));
  const [x,y]=layout[selected];
  return <section className="pg-card formation-designer">
    <header className="formation-designer__head"><div><h2 className="pg-h">{tr("Custom formation")}</h2><p className="hm-note">{tr("Select an outfield position, then click the pitch or adjust the sliders to move it.")}</p></div><button type="button" className="pg-link" onClick={onCancel}>{tr("Cancel")}</button></header>
    <div className="formation-designer__body">
      <div className="formation-designer__pitch" role="group" aria-label={tr("Formation editor pitch")} onClick={e=>{const r=e.currentTarget.getBoundingClientRect();setPoint((e.clientX-r.left)*100/r.width,(e.clientY-r.top)*100/r.height);}}>
        <span className="formation-designer__half"/><span className="formation-designer__circle"/><span className="formation-designer__box top"/><span className="formation-designer__box bottom"/>
        {layout.map(([px,py],i)=><button type="button" key={i} disabled={i===0} className={'formation-designer__marker'+(selected===i?' is-selected':'')+(i===0?' is-keeper':'')} style={{left:px+'%',top:py+'%'}} aria-label={`${positions[i]} · ${i+1}`} aria-pressed={i===selected} onClick={e=>{e.stopPropagation();setSelected(i);}}>{positions[i]}</button>)}
      </div>
      <div className="formation-designer__controls">
        <label className="tac-field"><span className="fd-label">{tr("Formation name")}</span><input className="fd-input" maxLength={30} value={name} onChange={e=>setName(e.target.value)}/></label>
        <TacticalSelect label={tr("Position")} value={positions[selected]} options={CUSTOM_POSITIONS.map(p=>({value:p,label:p}))} onChange={p=>setPositions(prev=>prev.map((slot,i)=>i===selected?p:slot))}/>
        <label className="tac-field"><span className="fd-label">{tr("Horizontal position")} · {x}%</span><input type="range" min={5} max={95} value={x} onChange={e=>setPoint(Number(e.target.value),y)}/></label>
        <label className="tac-field"><span className="fd-label">{tr("Vertical position")} · {y}%</span><input type="range" min={5} max={95} value={y} onChange={e=>setPoint(x,Number(e.target.value))}/></label>
        {!shape&&<p className="fd-warn" role="status">{tr("Enter a name and keep all eleven positions at least 8% apart.")}</p>}
        <button type="button" className="tactical-primary" disabled={!shape} onClick={()=>shape&&onSave(shape)}>{tr("Save & use formation")}</button>
        <button type="button" className="pg-link" onClick={()=>{setPositions([...slotsOf(base)]);setLayout(layoutOf(base).map(([a,b])=>[a,b] as [number,number]));}}>{tr("Reset layout")}</button>
      </div>
    </div>
  </section>;
}

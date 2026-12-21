import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { createCustomFormation, CUSTOM_POSITIONS, formationLabel, type Formation } from '../engine/match';
import { changeDraftPosition, commitDraft, draftHistory, draftOf, moveDraft, pitchPoint, redoDraft, undoDraft, type Point } from '../engine/formation-draft';
import TacticalSelect from './TacticalSelect';
import { tr } from '../i18n';

interface Drag { index: number; pointer: number; clientX: number; clientY: number; origin: Point; moved: boolean }
interface Preview { index: number; point: Point; valid: boolean }
export default function FormationDesigner({base,onSave,onCancel}:{base:Formation;onSave:(f:Formation)=>void;onCancel:()=>void}) {
  const [name,setName]=useState((formationLabel(base)+' custom').slice(0,30));
  const [history,setHistory]=useState(()=>draftHistory(base));
  const [selected,setSelected]=useState(1);
  const [snap,setSnap]=useState(false);
  const [preview,setPreview]=useState<Preview|null>(null);
  const [blocked,setBlocked]=useState(false);
  const pitch=useRef<HTMLDivElement>(null);
  const drag=useRef<Drag|null>(null);
  const {positions,layout}=history.present;
  const shape=createCustomFormation(name,positions,layout);
  const [x,y]=layout[selected];
  const place=(index:number,point:Point)=>{
    const next=moveDraft(history.present,index,point);
    setBlocked(!next);
    if(next) setHistory(h=>commitDraft(h,next));
  };
  const changePosition=(position:string)=>{
    const next=changeDraftPosition(history.present,selected,position);
    if(next) { setHistory(h=>commitDraft(h,next));setBlocked(false); }
  };
  const dragPoint=(e:ReactPointerEvent<HTMLButtonElement>,d:Drag):Point=>{
    const r=pitch.current!.getBoundingClientRect();
    return pitchPoint(d.origin[0]+(e.clientX-d.clientX)*100/r.width,d.origin[1]+(e.clientY-d.clientY)*100/r.height,snap);
  };
  const clearDrag=()=>{drag.current=null;setPreview(null);};
  return <section className="pg-card formation-designer">
    <header className="formation-designer__head"><div><h2 className="pg-h">{tr("Custom formation")}</h2><p className="hm-note">{tr("Drag players or click the pitch. Use arrow keys or sliders for precise positioning.")}</p></div><button type="button" className="pg-link" onClick={onCancel}>{tr("Cancel")}</button></header>
    <div className="formation-designer__body">
      <div className={'formation-designer__pitch'+(snap?' is-snapping':'')} ref={pitch} role="group" aria-label={tr("Formation editor pitch")} onClick={e=>{
        if(drag.current) return;
        const r=e.currentTarget.getBoundingClientRect();
        place(selected,pitchPoint((e.clientX-r.left)*100/r.width,(e.clientY-r.top)*100/r.height,snap));
      }}>
        <span className="formation-designer__half"/><span className="formation-designer__circle"/><span className="formation-designer__box top"/><span className="formation-designer__box bottom"/>
        {layout.map(([px,py],i)=>{
          const moving=preview?.index===i?preview:null;
          const [mx,my]=moving?.point??[px,py];
          return <button type="button" key={i} disabled={i===0}
            className={'formation-designer__marker'+(selected===i?' is-selected':'')+(i===0?' is-keeper':'')+(moving?' is-dragging':'')+(moving&&!moving.valid?' is-blocked':'')}
            style={{left:mx+'%',top:my+'%'}} aria-label={`${positions[i]} · ${i+1}`} aria-pressed={i===selected}
            onClick={e=>{e.stopPropagation();setSelected(i);}}
            onPointerDown={e=>{
              if(i===0||e.button!==0||drag.current) return;
              setSelected(i);setBlocked(false);
              drag.current={index:i,pointer:e.pointerId,clientX:e.clientX,clientY:e.clientY,origin:[px,py],moved:false};
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={e=>{
              const d=drag.current;
              if(!d||d.pointer!==e.pointerId||d.index!==i) return;
              if(!d.moved && Math.hypot(e.clientX-d.clientX,e.clientY-d.clientY)<4) return;
              d.moved=true;const point=dragPoint(e,d);
              setPreview({index:i,point,valid:!!moveDraft(history.present,i,point)});
            }}
            onPointerUp={e=>{
              const d=drag.current;
              if(!d||d.pointer!==e.pointerId||d.index!==i) return;
              if(d.moved || Math.hypot(e.clientX-d.clientX,e.clientY-d.clientY)>=4) place(i,dragPoint(e,d));
              clearDrag();
            }}
            onPointerCancel={e=>{if(drag.current?.pointer===e.pointerId)clearDrag();}}
            onLostPointerCapture={e=>{if(drag.current?.pointer===e.pointerId)clearDrag();}}
            onKeyDown={e=>{
              const delta:Record<string,Point>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
              const d=delta[e.key];if(!d) return;
              e.preventDefault();e.stopPropagation();setSelected(i);
              const step=e.shiftKey?5:1;
              place(i,pitchPoint(px+d[0]*step,py+d[1]*step,false));
            }}>{positions[i]}</button>;
        })}
      </div>
      <div className="formation-designer__controls">
        <label className="tac-field"><span className="fd-label">{tr("Formation name")}</span><input className="fd-input" maxLength={30} value={name} onChange={e=>setName(e.target.value)}/></label>
        <div className="formation-designer__history">
          <button type="button" className="tactical-secondary" disabled={!history.past.length||!!preview} onClick={()=>{setHistory(undoDraft);setBlocked(false);}}>{tr("Undo")}</button>
          <button type="button" className="tactical-secondary" disabled={!history.future.length||!!preview} onClick={()=>{setHistory(redoDraft);setBlocked(false);}}>{tr("Redo")}</button>
          <label className="formation-designer__snap"><input type="checkbox" checked={snap} onChange={e=>setSnap(e.target.checked)}/>{tr("Snap to 5% grid")}</label>
        </div>
        <TacticalSelect label={tr("Position")} value={positions[selected]} options={CUSTOM_POSITIONS.map(p=>({value:p,label:p}))} onChange={changePosition}/>
        <label className="tac-field"><span className="fd-label">{tr("Horizontal position")} · {x}%</span><input type="range" min={5} max={95} value={x} onChange={e=>place(selected,pitchPoint(Number(e.target.value),y,false))}/></label>
        <label className="tac-field"><span className="fd-label">{tr("Vertical position")} · {y}%</span><input type="range" min={5} max={95} value={y} onChange={e=>place(selected,pitchPoint(x,Number(e.target.value),false))}/></label>
        {(blocked||preview&&!preview.valid)&&<p className="fd-warn" role="status">{tr("Position is too close to another player.")}</p>}
        {!shape&&<p className="fd-warn" role="status">{tr("Enter a name and keep all eleven positions at least 8% apart.")}</p>}
        <button type="button" className="tactical-primary" disabled={!shape||!!preview} onClick={()=>shape&&onSave(shape)}>{tr("Save & use formation")}</button>
        <button type="button" className="pg-link" disabled={!!preview} onClick={()=>{setHistory(h=>commitDraft(h,draftOf(base)));setBlocked(false);}}>{tr("Reset layout")}</button>
      </div>
    </div>
  </section>;
}

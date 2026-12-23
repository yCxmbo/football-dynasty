import {useRef,useState} from 'react';
import {defaultRestartLayout,moveRestartMarker,normalizeRestartLayout,restartAttackFactor,restartCounterFactor,restartDefenceFactor,type RestartLayout,type RestartMarker} from '../engine/restart-layout';
import {DEFAULT_ROUTINES,type RoutineKind} from '../engine/routines';
import type {GameState} from '../engine/types';
import {pName} from '../engine/namesakes';
import {takersOf} from '../engine/leadership';
import {tr} from '../i18n';
import TacticalSelect from './TacticalSelect';

const kinds=[{value:'corner',label:'Attacking corners'},{value:'fk',label:'Attacking free kicks'},{value:'throwIn',label:'Attacking throw-ins'},{value:'cornerDefence',label:'Defending corners'},{value:'fkDefence',label:'Defending free kicks'},{value:'throwDefence',label:'Defending throw-ins'}] as const;
export default function RestartLayoutDesigner({g,update}:{g:GameState;update:(fn:(d:GameState)=>void)=>void}){
  const [kind,setKind]=useState<RoutineKind>('corner'),[selected,setSelected]=useState(''),[preview,setPreview]=useState<RestartMarker|null>(null),[warning,setWarning]=useState(false);
  const pitch=useRef<HTMLDivElement>(null),drag=useRef<{id:string;pointer:number;startX:number;startY:number;moved:boolean}|null>(null);
  const xi=g.lineup.filter(id=>g.players[id]?.clubId===g.userClubId&&g.players[id].pos!=='GK');
  const r=g.routines??DEFAULT_ROUTINES,layout=normalizeRestartLayout(r.layouts?.[kind]);
  const defending=kind.endsWith('Defence');
  const current=layout?.find(p=>p.id===selected);
  const taker=kind==='fk'?takersOf(g).fk:kind==='corner'?takersOf(g).corner:kind==='throwIn'?r.throwTaker:undefined;
  const active=xi.filter(id=>defending?(kind!=='cornerDefence'||id!==r.cornerOutlet):id!==taker).map(id=>({id,attrs:g.players[id].attributes}));
  const available=layout?.filter(p=>active.some(a=>a.id===p.id)).length??0;
  const save=(next?:RestartLayout)=>update(d=>{
    const routines=d.routines??={...DEFAULT_ROUTINES};
    if(next)(routines.layouts??={})[kind]=next;else if(routines.layouts)delete routines.layouts[kind];
  });
  const rebuild=()=>{setSelected('');setWarning(false);save(defaultRestartLayout(kind,xi));};
  const point=(id:string,clientX:number,clientY:number):RestartMarker|undefined=>{
    const box=pitch.current?.getBoundingClientRect();
    if(!box||!box.width||!box.height)return;
    return {id,x:Math.round(Math.max(5,Math.min(95,(clientX-box.left)/box.width*100))/5)*5,y:Math.round(Math.max(5,Math.min(95,(clientY-box.top)/box.height*100))/5)*5};
  };
  const move=(id:string,x:number,y:number)=>{
    if(!layout)return;
    const next=moveRestartMarker(layout,id,x,y);
    setWarning(!next);if(next)save(next);
  };
  const name=(id:string)=>g.players[id]?pName(g.players[id]):tr("Unavailable player");
  const inactive=(id:string)=>!active.some(p=>p.id===id);
  const attackKind=kind==='corner'||kind==='fk'||kind==='throwIn'?kind:undefined;
  const defenceKind=kind==='cornerDefence'||kind==='fkDefence'||kind==='throwDefence'?kind:undefined;
  const attackFactor=attackKind?restartAttackFactor(r,attackKind,active):1;
  const counter=kind==='corner'||kind==='fk'?restartCounterFactor(r,kind,active):1;
  const defenceFactor=defenceKind?restartDefenceFactor(r,defenceKind,DEFAULT_ROUTINES,active):1;
  return <div className="sp-routines restart-designer">
    <div className="tactical-library__head"><div><h3 className="pg-h">{tr("Set-piece pitch designer")}</h3><p className="hm-note">{tr("Save separate player positions for each restart. The diagram is a tactical plan, not a simulated trajectory.")}</p></div></div>
    <TacticalSelect label={tr("Restart type")} value={kind} options={kinds.map(k=>({value:k.value,label:tr(k.label)}))} onChange={v=>{setKind(v as RoutineKind);setSelected('');setPreview(null);setWarning(false);}}/>
    <div className="restart-designer__actions">
      {!layout?<button type="button" className="tactical-primary" disabled={!xi.length} onClick={rebuild}>{tr("Create custom layout")}</button>:<>
        <button type="button" className="tactical-secondary" disabled={!xi.length} onClick={()=>{if(window.confirm(tr("Replace this layout with the current XI?")))rebuild();}}>{tr("Rebuild from XI")}</button>
        <button type="button" className="pg-link" onClick={()=>{setSelected('');setWarning(false);save();}}>{tr("Use automatic positions")}</button>
      </>}
    </div>
    {layout&&<><div className="restart-designer__body">
      <div className="restart-designer__pitch" ref={pitch} role="group" aria-label={tr("Set-piece player positions")}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <rect x="3" y="3" width="94" height="94" fill="none" stroke="#c4e4d488" strokeWidth=".5"/><path d="M20 3V38H80V3 M36 3V15H64V3 M44 3V1H56V3" fill="none" stroke="#c4e4d488" strokeWidth=".6"/>
          <circle cx="50" cy="24" r=".7" fill="#cfebdc"/><path d="M38 38Q50 55 62 38" fill="none" stroke="#c4e4d488" strokeWidth=".5"/>
          {!defending&&<><rect x="3" y="65" width="94" height="32" fill="#6adcba18"/><path d="M3 65H97" stroke="#8cdcca" strokeDasharray="2 2" strokeWidth=".6"/></>}
        </svg>
        {layout.map(p=>{
          const shown=preview?.id===p.id?preview:p;
          const blocked=preview?.id===p.id&&!moveRestartMarker(layout,p.id,preview.x,preview.y);
          return <button type="button" key={p.id} className={'restart-designer__marker'+(selected===p.id?' is-selected':'')+(inactive(p.id)?' is-inactive':'')+(blocked?' is-blocked':'')} style={{left:shown.x+'%',top:shown.y+'%'}}
            aria-label={name(p.id)+' · '+p.x+'%, '+p.y+'%'} aria-pressed={selected===p.id} onClick={()=>setSelected(p.id)}
            onPointerDown={e=>{if(e.button!==0)return;setSelected(p.id);setWarning(false);drag.current={id:p.id,pointer:e.pointerId,startX:e.clientX,startY:e.clientY,moved:false};e.currentTarget.setPointerCapture(e.pointerId);}}
            onPointerMove={e=>{if(drag.current?.id!==p.id||drag.current.pointer!==e.pointerId)return;if(Math.hypot(e.clientX-drag.current.startX,e.clientY-drag.current.startY)<4&&!drag.current.moved)return;drag.current.moved=true;const next=point(p.id,e.clientX,e.clientY);if(next)setPreview(next);}}
            onPointerUp={e=>{if(drag.current?.id!==p.id||drag.current.pointer!==e.pointerId)return;const next=drag.current.moved?point(p.id,e.clientX,e.clientY):undefined;drag.current=null;setPreview(null);if(next)move(p.id,next.x,next.y);}}
            onPointerCancel={()=>{drag.current=null;setPreview(null);}}
            onLostPointerCapture={()=>{drag.current=null;setPreview(null);}}
            onKeyDown={e=>{const delta:Record<string,[number,number]>={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,-5],ArrowDown:[0,5]};const d=delta[e.key];if(d){e.preventDefault();setSelected(p.id);move(p.id,p.x+d[0],p.y+d[1]);}}}>
            <strong>{g.players[p.id]?.number??'–'}</strong><small>{name(p.id).split(' ').slice(-1)[0]}</small>
          </button>;
        })}
      </div>
      <div className="restart-designer__details">
        <p className="hm-note">{tr("Drag players or use arrow keys. The goal is at the top; wide deliveries are drawn from the left.")}</p>
        <div className="movement-planner__coverage"><div><span>{tr("Available assignments")}</span><strong>{available}/{layout.length}</strong></div><div><span>{defending?tr("Projected defensive modifier"):tr("Projected attacking modifier")}</span><strong>{((defending?defenceFactor:attackFactor)*100-100).toFixed(1)}%</strong></div></div>
        {defending?<p className="hm-note">{tr("Defensive estimate uses a mixed opposition routine.")}</p>:<p className="hm-note">{tr("Selected takers are excluded; automatic takers may change at match time.")}</p>}
        {(kind==='corner'||kind==='fk')&&<p className="hm-note">{tr("Counterattack risk modifier")}: {counter.toFixed(2)}×</p>}
        {kind==='throwIn'&&(r.throwIn??'mixed')==='mixed'&&<p className="hm-note fd-warn">{tr("Choose a non-default throw-in routine to activate this attacking layout.")}</p>}
        {kind==='fk'&&['shoot','mixed'].includes(r.fk)&&<p className="hm-note fd-warn">{tr("Attacking free-kick positioning applies to delivered or short routines, not direct shots.")}</p>}
        {current&&<div className="restart-designer__nudge"><strong>{name(current.id)}</strong><span>{current.x}%, {current.y}%</span><div role="group" aria-label={tr("Move selected player")}>{[['←',-5,0],['↑',0,-5],['↓',0,5],['→',5,0]].map(([label,dx,dy])=><button key={String(label)} type="button" className="tactical-secondary" aria-label={String(label)} onClick={()=>move(current.id,current.x+Number(dx),current.y+Number(dy))}>{label}</button>)}</div></div>}
        {warning&&<p className="fd-warn" role="status">{tr("Players cannot occupy overlapping positions.")}</p>}
        {available<layout.length&&<p className="hm-note">{tr("Unavailable players and the restart taker are ignored. Rebuild the layout to use the current XI.")}</p>}
      </div>
    </div><p className="hm-note">{tr("Moving positions creates a different familiarity record. Training and match use build knowledge of that layout.")}</p></>}
  </div>;
}

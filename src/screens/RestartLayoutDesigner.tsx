import {useRef,useState} from 'react';
import {defaultRestartLayout,moveRestartMarker,normalizeRestartLayout,restartAttackFactor,restartCounterFactor,restartDefenceFactor,type RestartLayout,type RestartMarker} from '../engine/restart-layout';
import {DEFAULT_ROUTINES,CORNERS,BODIES,cornerRoutineForSide,enableCornerVariant,disableCornerVariant,cornerDisplayX,routineKnowledge,orderedTakers,type CornerSide,type CornerAttackVariant,type CornerDefenceVariant,type RoutineKind} from '../engine/routines';
import type {GameState} from '../engine/types';
import {pName} from '../engine/namesakes';
import {takersOf} from '../engine/leadership';
import {tr} from '../i18n';
import TacticalSelect from './TacticalSelect';

const kinds=[{value:'corner',label:'Attacking corners'},{value:'fk',label:'Attacking free kicks'},{value:'throwIn',label:'Attacking throw-ins'},{value:'cornerDefence',label:'Defending corners'},{value:'fkDefence',label:'Defending free kicks'},{value:'throwDefence',label:'Defending throw-ins'}] as const;
export default function RestartLayoutDesigner({g,update}:{g:GameState;update:(fn:(d:GameState)=>void)=>void}){
  const [kind,setKind]=useState<RoutineKind>('corner'),[selected,setSelected]=useState(''),[preview,setPreview]=useState<RestartMarker|null>(null),[warning,setWarning]=useState(false);
  const [flank,setFlank]=useState<'general'|CornerSide>('general');
  const pitch=useRef<HTMLDivElement>(null),drag=useRef<{id:string;pointer:number;startX:number;startY:number;moved:boolean}|null>(null);
  const xi=g.lineup.filter(id=>g.players[id]?.clubId===g.userClubId&&g.players[id].pos!=='GK');
  const base=g.routines??DEFAULT_ROUTINES,defending=kind.endsWith('Defence'),cornerKind=kind==='corner'||kind==='cornerDefence';
  const side=cornerKind&&flank!=='general'?flank:undefined,phase=defending?'defence':'attack';
  const variant=side?base.cornerVariants?.[side]?.[phase]:undefined;
  const r=cornerKind?cornerRoutineForSide(base,side,phase)??base:base;
  const editable=!side||!!variant,layout=editable?normalizeRestartLayout(r.layouts?.[kind]):undefined;
  const clearSelection=()=>{drag.current=null;setSelected('');setPreview(null);setWarning(false);};
  const patchAttack=(patch:Partial<CornerAttackVariant>)=>update(d=>{if(side){const v=d.routines?.cornerVariants?.[side]?.attack;if(v)Object.assign(v,patch);}});
  const patchDefence=(patch:Partial<CornerDefenceVariant>)=>update(d=>{if(side){const v=d.routines?.cornerVariants?.[side]?.defence;if(v)Object.assign(v,patch);}});
  const playerOptions=[{value:'',label:tr("Automatic selection")},...Object.values(g.players).filter(p=>p.clubId===g.userClubId&&p.squad==='First team'&&p.pos!=='GK').map(p=>({value:p.id,label:pName(p)}))];
  const current=layout?.find(p=>p.id===selected);
  const taker=kind==='fk'?takersOf(g).fk:kind==='corner'?(orderedTakers(r,'corner',xi,takersOf(g).corner,side)[0]):kind==='throwIn'?r.throwTaker:undefined;
  const active=xi.filter(id=>defending?(kind!=='cornerDefence'||id!==r.cornerOutlet):id!==taker).map(id=>({id,attrs:g.players[id].attributes}));
  const available=layout?.filter(p=>active.some(a=>a.id===p.id)).length??0;
  const save=(next?:RestartLayout)=>update(d=>{
    const routines=d.routines??={...DEFAULT_ROUTINES};
    if(side){const v=routines.cornerVariants?.[side]?.[phase];if(v)v.layout=next;return;}
    if(next)(routines.layouts??={})[kind]=next;else if(routines.layouts)delete routines.layouts[kind];
  });
  const rebuild=()=>{setSelected('');setWarning(false);save(defaultRestartLayout(kind,xi));};
  const point=(id:string,clientX:number,clientY:number):RestartMarker|undefined=>{
    const box=pitch.current?.getBoundingClientRect();
    if(!box||!box.width||!box.height)return;
    return {id,x:cornerDisplayX(Math.round(Math.max(5,Math.min(95,(clientX-box.left)/box.width*100))/5)*5,side),y:Math.round(Math.max(5,Math.min(95,(clientY-box.top)/box.height*100))/5)*5};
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
    <TacticalSelect label={tr("Restart type")} value={kind} options={kinds.map(k=>({value:k.value,label:tr(k.label)}))} onChange={v=>{setKind(v as RoutineKind);setFlank('general');clearSelection();}}/>
    {cornerKind&&<><TacticalSelect label={tr("Corner flank")} value={flank} options={[{value:'general',label:tr("General corner setup")},{value:'left',label:tr("Left corner")},{value:'right',label:tr("Right corner")}]} onChange={v=>{setFlank(v as typeof flank);clearSelection();}}/>
      <p className="hm-note">{tr("Flanks are defined from the attacking team's perspective. An unconfigured flank uses the general setup.")}</p>
      {side&&<div className="restart-designer__actions">{variant?<><button type="button" className="tactical-secondary" onClick={()=>{if(window.confirm(tr("Remove this flank override?"))){update(d=>{if(d.routines)disableCornerVariant(d.routines,side,phase);});clearSelection();}}}>{tr("Use general corner setup")}</button><strong>{tr("Familiarity")} {Math.round(routineKnowledge(r,kind,g.userClubId))}%</strong></>:<button type="button" className="tactical-primary" onClick={()=>{update(d=>{enableCornerVariant(d.routines??={...DEFAULT_ROUTINES},side,phase);});clearSelection();}}>{tr("Customize this flank")}</button>}</div>}
      {side&&variant&&<div className="sp-grid">{!defending?<>
        <TacticalSelect label={tr("Corners")} value={r.corner} options={CORNERS.map(o=>({value:o.id,label:tr(o.label),detail:tr(o.desc)}))} onChange={v=>patchAttack({corner:v as CornerAttackVariant['corner']})}/>
        <TacticalSelect label={tr("Corner delivery")} value={r.cornerDelivery??'mixed'} options={[{value:'mixed',label:tr("Mixed")},{value:'inswing',label:tr("Inswinging")},{value:'outswing',label:tr("Outswinging")}]} onChange={v=>patchAttack({cornerDelivery:v as CornerAttackVariant['cornerDelivery']})}/>
        <TacticalSelect label={tr("Players forward")} value={r.bodies} options={BODIES.map(o=>({value:o.id,label:tr(o.label),detail:tr(o.desc)}))} onChange={v=>patchAttack({bodies:v as CornerAttackVariant['bodies']})}/>
        <TacticalSelect label={tr("Preferred corner receiver")} value={r.cornerTarget??''} options={playerOptions} onChange={v=>patchAttack({cornerTarget:v||undefined})}/>
      </>:<>
        <TacticalSelect label={tr("Marking system")} value={r.cornerMarking??'mixed'} options={[{value:'mixed',label:tr("Mixed")},{value:'zonal',label:tr("Zonal marking")},{value:'man',label:tr("Man-marking")},{value:'hybrid',label:tr("Hybrid marking")}]} onChange={v=>patchDefence({cornerMarking:v as CornerDefenceVariant['cornerMarking']})}/>
        <TacticalSelect label={tr("Post protection")} value={r.cornerPosts??'none'} options={[{value:'none',label:tr("No dedicated post guards")},{value:'near',label:tr("Near post")},{value:'far',label:tr("Far post")},{value:'both',label:tr("Both posts")}]} onChange={v=>patchDefence({cornerPosts:v as CornerDefenceVariant['cornerPosts']})}/>
        <TacticalSelect label={tr("Counterattack outlet")} value={r.cornerOutlet??''} options={[{value:'',label:tr("Everyone defends")},...playerOptions.slice(1)]} onChange={v=>patchDefence({cornerOutlet:v||undefined})}/>
      </>}</div>}
    </>}
    {editable&&<div className="restart-designer__actions">
      {!layout?<button type="button" className="tactical-primary" disabled={!xi.length} onClick={rebuild}>{tr("Create custom layout")}</button>:<>
        <button type="button" className="tactical-secondary" disabled={!xi.length} onClick={()=>{if(window.confirm(tr("Replace this layout with the current XI?")))rebuild();}}>{tr("Rebuild from XI")}</button>
        <button type="button" className="pg-link" onClick={()=>{setSelected('');setWarning(false);save();}}>{tr("Use automatic positions")}</button>
      </>}
    </div>}
    {layout&&<><div className="restart-designer__body">
      <div className="restart-designer__pitch" ref={pitch} role="group" aria-label={tr("Set-piece player positions")}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <rect x="3" y="3" width="94" height="94" fill="none" stroke="#c4e4d488" strokeWidth=".5"/><path d="M20 3V38H80V3 M36 3V15H64V3 M44 3V1H56V3" fill="none" stroke="#c4e4d488" strokeWidth=".6"/>
          {cornerKind&&<circle cx={side==='right'?95:5} cy="5" r="1.5" fill="#e5b852"/>}<circle cx="50" cy="24" r=".7" fill="#cfebdc"/><path d="M38 38Q50 55 62 38" fill="none" stroke="#c4e4d488" strokeWidth=".5"/>
          {!defending&&<><rect x="3" y="65" width="94" height="32" fill="#6adcba18"/><path d="M3 65H97" stroke="#8cdcca" strokeDasharray="2 2" strokeWidth=".6"/></>}
        </svg>
        {layout.map(p=>{
          const shown=preview?.id===p.id?preview:p;
          const blocked=preview?.id===p.id&&!moveRestartMarker(layout,p.id,preview.x,preview.y);
          return <button type="button" key={p.id} className={'restart-designer__marker'+(selected===p.id?' is-selected':'')+(inactive(p.id)?' is-inactive':'')+(blocked?' is-blocked':'')} style={{left:cornerDisplayX(shown.x,side)+'%',top:shown.y+'%'}}
            aria-label={name(p.id)+' · '+cornerDisplayX(p.x,side)+'%, '+p.y+'%'} aria-pressed={selected===p.id} onClick={()=>setSelected(p.id)}
            onPointerDown={e=>{if(e.button!==0)return;setSelected(p.id);setWarning(false);drag.current={id:p.id,pointer:e.pointerId,startX:e.clientX,startY:e.clientY,moved:false};e.currentTarget.setPointerCapture(e.pointerId);}}
            onPointerMove={e=>{if(drag.current?.id!==p.id||drag.current.pointer!==e.pointerId)return;if(Math.hypot(e.clientX-drag.current.startX,e.clientY-drag.current.startY)<4&&!drag.current.moved)return;drag.current.moved=true;const next=point(p.id,e.clientX,e.clientY);if(next)setPreview(next);}}
            onPointerUp={e=>{if(drag.current?.id!==p.id||drag.current.pointer!==e.pointerId)return;const next=drag.current.moved?point(p.id,e.clientX,e.clientY):undefined;drag.current=null;setPreview(null);if(next)move(p.id,next.x,next.y);}}
            onPointerCancel={()=>{drag.current=null;setPreview(null);}}
            onLostPointerCapture={()=>{drag.current=null;setPreview(null);}}
            onKeyDown={e=>{const delta:Record<string,[number,number]>={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,-5],ArrowDown:[0,5]};const d=delta[e.key];if(d){e.preventDefault();setSelected(p.id);move(p.id,p.x+(side==='right'?-d[0]:d[0]),p.y+d[1]);}}}>
            <strong>{g.players[p.id]?.number??'–'}</strong><small>{name(p.id).split(' ').slice(-1)[0]}</small>
          </button>;
        })}
      </div>
      <div className="restart-designer__details">
        <p className="hm-note">{side==='right'?tr("Drag players or use arrow keys. The goal is at the top; delivery is from the right."):tr("Drag players or use arrow keys. The goal is at the top; wide deliveries are drawn from the left.")}</p>
        <div className="movement-planner__coverage"><div><span>{tr("Available assignments")}</span><strong>{available}/{layout.length}</strong></div><div><span>{defending?tr("Projected defensive modifier"):tr("Projected attacking modifier")}</span><strong>{((defending?defenceFactor:attackFactor)*100-100).toFixed(1)}%</strong></div></div>
        {defending?<p className="hm-note">{tr("Defensive estimate uses a mixed opposition routine.")}</p>:<p className="hm-note">{tr("Selected takers are excluded; automatic takers may change at match time.")}</p>}
        {(kind==='corner'||kind==='fk')&&<p className="hm-note">{tr("Counterattack risk modifier")}: {counter.toFixed(2)}×</p>}
        {kind==='throwIn'&&(r.throwIn??'mixed')==='mixed'&&<p className="hm-note fd-warn">{tr("Choose a non-default throw-in routine to activate this attacking layout.")}</p>}
        {kind==='fk'&&['shoot','mixed'].includes(r.fk)&&<p className="hm-note fd-warn">{tr("Attacking free-kick positioning applies to delivered or short routines, not direct shots.")}</p>}
        {current&&<div className="restart-designer__nudge"><strong>{name(current.id)}</strong><span>{cornerDisplayX(current.x,side)}%, {current.y}%</span><div role="group" aria-label={tr("Move selected player")}>{[['←',-5,0],['↑',0,-5],['↓',0,5],['→',5,0]].map(([label,dx,dy])=><button key={String(label)} type="button" className="tactical-secondary" aria-label={String(label)} onClick={()=>move(current.id,current.x+(side==='right'?-Number(dx):Number(dx)),current.y+Number(dy))}>{label}</button>)}</div></div>}
        {warning&&<p className="fd-warn" role="status">{tr("Players cannot occupy overlapping positions.")}</p>}
        {available<layout.length&&<p className="hm-note">{tr("Unavailable players and the restart taker are ignored. Rebuild the layout to use the current XI.")}</p>}
      </div>
    </div><p className="hm-note">{tr("Moving positions creates a different familiarity record. Training and match use build knowledge of that layout.")}</p></>}
  </div>;
}

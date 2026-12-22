import { useState } from 'react';
import { analyseTacticalPhase, type Lane } from '../engine/tactical-analysis';
import type { RolePhase } from '../engine/phase-roles';
import type { Tactic } from '../engine/tactics';
import type { Player } from '../engine/types';
import { formationLabel } from '../engine/match';
import { ROLE_BY_ID } from '../engine/roles';
import { pName } from '../engine/namesakes';
import { tr } from '../i18n';
import TacticalSelect from './TacticalSelect';

const lanes:Lane[]=['left','centre','right'];
const laneLabel=(lane:Lane)=>lane==='left'?tr("Left flank"):lane==='right'?tr("Right flank"):tr("Central channel");
export default function TacticalAnalysis({tactic,xi}:{tactic:Tactic;xi:(Player|undefined)[]}){
  const [phase,setPhase]=useState<RolePhase>('attack'),[origin,setOrigin]=useState('all');
  const a=analyseTacticalPhase(tactic,phase,xi,tactic.instr);
  const selected=a.active.find(i=>a.players[i]?.id===origin);
  const links=selected===undefined?a.passes:a.passes.filter(l=>l.from===selected);
  const laneCounts=phase==='attack'?a.attackLanes:a.defenceLanes;
  const name=(i:number)=>{const p=xi.find(p=>p&&p.id===a.players[i]?.id);return p?pName(p):a.slots[i];};
  return <section className="pg-card tactical-diagnostics">
    <div className="tactical-library__head"><div><h2 className="pg-h">{tr("Tactical analysis")}</h2><p className="hm-note">{tr("Projected from your selected shape and roles, not recorded match events.")}</p></div>
      <div className="fd-seg" role="group" aria-label={tr("Tactical phase")}>
        <button type="button" className={'fd-seg__opt'+(phase==='attack'?' is-on':'')} aria-pressed={phase==='attack'} onClick={()=>{setPhase('attack');setOrigin('all');}}>{tr("In possession")}</button>
        <button type="button" className={'fd-seg__opt'+(phase==='defence'?' is-on':'')} aria-pressed={phase==='defence'} onClick={()=>{setPhase('defence');setOrigin('all');}}>{tr("Out of possession")}</button>
      </div>
    </div>
    <div className="tactical-diagnostics__grid">
      <div className="tactical-diagnostics__visual">
        <div className="movement-planner__pitch">
          <div className="movement-planner__pitch-label">{formationLabel(a.formation)} · {phase==='attack'?tr("Projected passing routes"):tr("Defensive coverage")}</div>
          <svg viewBox="0 0 100 100" role="img" aria-label={phase==='attack'?tr("Projected passing routes"):tr("Defensive coverage")}>
            {lanes.map((lane,i)=><rect key={lane} x={3+i*94/3} y={phase==='attack'?3:50} width={94/3} height={47} fill={laneCounts[lane]===0?'#d17b5e22':'#6ad8c41a'} stroke="#b2e5d038" strokeWidth=".4"/>)}
            <rect x="3" y="3" width="94" height="94" rx="1" fill="none" stroke="#c4e4d488" strokeWidth=".5"/>
            <path d="M3 50H97 M27 3V20H73V3 M27 97V80H73V97" fill="none" stroke="#c4e4d488" strokeWidth=".5"/><circle cx="50" cy="50" r="10" fill="none" stroke="#c4e4d488" strokeWidth=".5"/>
            {phase==='attack'&&links.map(l=>{
              const [x1,y1]=a.layout[l.from],[x2,y2]=a.layout[l.to];
              const dx=x2-x1,dy=y2-y1,d=Math.hypot(dx,dy),ux=dx/d,uy=dy/d;
              const tx=x2-ux*5,ty=y2-uy*5;
              return <g key={l.from+'-'+l.to}><line x1={x1+ux*4} y1={y1+uy*4} x2={tx} y2={ty} stroke="#f2cb77" strokeOpacity={selected===undefined?.42+l.score*.5:.95} strokeWidth={.55+l.score*.65}/><path d={`M ${tx} ${ty} L ${tx-ux*2.7-uy*1.4} ${ty-uy*2.7+ux*1.4} L ${tx-ux*2.7+uy*1.4} ${ty-uy*2.7-ux*1.4} Z`} fill="#f2cb77" fillOpacity=".9"/></g>;
            })}
            {a.active.map(i=>{const [x,y]=a.layout[i],highlight=phase==='attack'?selected===i||a.reachableAdvanced.includes(i):a.cover.includes(i);return <g key={i}><circle cx={x} cy={y} r="4.1" fill="#132d3b" stroke={highlight?'#6dded4':'#b8ced0'} strokeWidth={highlight?1.35:.65}/><text x={x} y={y+1} fontSize="2.7" fontWeight="bold" textAnchor="middle" fill="#fff">{a.slots[i]}</text></g>;})}
          </svg>
        </div>
        {phase==='attack'&&<TacticalSelect label={tr("Show outlets from")} value={selected===undefined?'all':origin} options={[{value:'all',label:tr("All players")},...a.active.map(i=>({value:a.players[i]!.id,label:name(i),detail:a.slots[i]}))]} onChange={setOrigin}/>}
        {phase==='attack'&&selected!==undefined&&<div className="tactical-diagnostics__outlets">{links.length?links.map(l=><span key={l.to}>{name(l.from)} → <strong>{name(l.to)}</strong></span>):<span>{tr("No projected forward outlet within passing range.")}</span>}</div>}
      </div>
      <div className="tactical-diagnostics__readout">
        <div className="movement-planner__coverage"><div><span>{phase==='attack'?tr("Advanced outlets reached"):tr("Defensive cover players")}</span><strong>{phase==='attack'?a.reachableAdvanced.length+'/'+a.advanced.length:a.cover.length}</strong></div><div><span>{tr("Phase role fit")}</span><strong>{a.fit.toFixed(1)}/5</strong></div></div>
        <h3 className="pg-h">{phase==='attack'?tr("Advanced lane occupancy"):tr("Defensive lane occupancy")}</h3>
        <div className="tactical-diagnostics__lanes">{lanes.map(lane=><div key={lane} className={laneCounts[lane]===0?'is-empty':''}><span>{laneLabel(lane)}</span><strong>{laneCounts[lane]}</strong><div className="tactical-diagnostics__lane-meter"><i style={{width:Math.min(100,laneCounts[lane]*25)+'%'}}/></div></div>)}</div>
        <h3 className="pg-h">{tr("Coaching recommendations")}</h3>
        <ul className="tac-notes">
          {a.active.length<11&&<li className="tac-notes__warn">{tr("Complete the starting XI before assessing this shape.")}</li>}
          {phase==='attack'?<>
            {a.advanced.length===0&&<li className="tac-notes__warn">{tr("No advanced outlets. Consider pushing a runner or forward into a higher position.")}</li>}
            {a.unreachableAdvanced.length>0&&<li className="tac-notes__warn">{tr("Some advanced players lack a projected route from deep. Try closer support or longer passing.")} <strong>{a.unreachableAdvanced.map(name).join(' · ')}</strong></li>}
            {a.advanced.length>0&&a.unreachableAdvanced.length===0&&<li className="tac-notes__good">{tr("All advanced players have a projected route from deep.")}</li>}
            {(a.attackLanes.left===0||a.attackLanes.right===0)&&<li className="tac-notes__warn">{tr("One or both attacking flanks are empty. Add width if stretching the defence is your goal.")}</li>}
          </>:<>
            {a.defenceLanes.centre===0&&<li className="tac-notes__warn">{tr("No central defensive cover. Consider a holding midfielder or deeper defender.")}</li>}
            {(a.defenceLanes.left===0||a.defenceLanes.right===0)&&<li className="tac-notes__warn">{tr("One or both defensive flanks lack cover. Consider wider defensive positioning.")}</li>}
            {lanes.every(lane=>a.defenceLanes[lane]>0)&&<li className="tac-notes__good">{tr("All three defensive lanes have planned cover.")}</li>}
          </>}
          {a.misfits.map(m=><li key={m.slot} className="tac-notes__warn"><strong>{name(m.slot)}</strong> · {tr(ROLE_BY_ID[a.roles[m.slot].role].name)} · {m.stars.toFixed(1)}★ — {tr("Consider a more suitable role or player.")}</li>)}
        </ul>
        <p className="hm-note">{phase==='attack'?tr("Routes use passing range, player attributes and shape. They do not predict successful passes."):tr("Coverage counts deeper players with defensive role responsibilities, not actual opponent pressure.")}</p>
      </div>
    </div>
  </section>;
}

import { normalizeMovementPolicy, positionalMovement, type MovementPolicy, type MovementLink, type FlankRun } from '../engine/positional-movement';
import { formationLabel, slotsOf } from '../engine/match';
import { partnershipMap } from '../engine/partnerships';
import type { Tactic } from '../engine/tactics';
import type { Player } from '../engine/types';
import { pName } from '../engine/namesakes';
import { tr } from '../i18n';
import TacticalSelect from './TacticalSelect';

const kindLabel=(k:MovementLink['kind'])=>k==='overlap'?tr("Overlap"):k==='underlap'?tr("Underlap"):k==='inversion'?tr("Inverted support"):tr("Drop and run");
export default function MovementPlanPanel({tactic,xi,players,onChange}:{tactic:Tactic;xi:string[];players:Record<string,Player>;onChange:(v:Partial<MovementPolicy>|null)=>void}){
  const p=normalizeMovementPolicy(tactic.movement);
  const enabled=!!tactic.movement;
  const plan=positionalMovement(tactic,xi.map(id=>players[id]?id:null),p,Object.fromEntries(xi.map(id=>[id,players[id]?partnershipMap(players[id]):undefined])));
  const slots=slotsOf(plan.formation);
  const name=(i:number)=>{const id=plan.ids[i];return id&&players[id]?pName(players[id]):slots[i];};
  const flankOptions=[{value:'auto',label:tr("Automatic")},{value:'overlap',label:tr("Overlap")},{value:'underlap',label:tr("Underlap")},{value:'hold',label:tr("No planned flank runs")}];
  return <section className="pg-card movement-planner">
    <div className="tactical-library__head"><div><h2 className="pg-h">{tr("Positional movement")}</h2><p className="hm-note">{tr("Plan combinations and counterattack coverage in possession.")}</p></div>
      <button type="button" className={enabled?"tactical-secondary":"tactical-primary"} aria-pressed={enabled} onClick={()=>onChange(enabled?null:{})}>{enabled?tr("Disable movement plan"):tr("Enable movement plan")}</button>
    </div>
    {enabled&&<><div className="pressing-policy-grid">
      <TacticalSelect label={tr("Left flank")} value={p.left} options={flankOptions} onChange={v=>onChange({left:v as FlankRun})}/>
      <TacticalSelect label={tr("Right flank")} value={p.right} options={flankOptions} onChange={v=>onChange({right:v as FlankRun})}/>
      <TacticalSelect label={tr("Rest defence")} value={p.restDefence} options={[{value:'balanced',label:tr("Balanced")},{value:'secure',label:tr("Protect transitions")},{value:'commit',label:tr("Commit to attack")}]} onChange={v=>onChange({restDefence:v as MovementPolicy['restDefence']})}/>
    </div>
    <div className="movement-planner__body">
      <div className="movement-planner__pitch"><div className="movement-planner__pitch-label">{formationLabel(plan.formation)} · {tr("In possession")}</div>
        <svg viewBox="0 0 100 100" role="img" aria-label={tr("Planned movement connections")}>
          <rect x="3" y="3" width="94" height="94" rx="1" fill="none" stroke="#c4e4d488" strokeWidth=".5"/>
          <path d="M3 50H97 M27 3V20H73V3 M27 97V80H73V97" fill="none" stroke="#c4e4d488" strokeWidth=".5"/><circle cx="50" cy="50" r="10" fill="none" stroke="#c4e4d488" strokeWidth=".5"/>
          {plan.links.map(l=><line key={l.from+'-'+l.to} x1={plan.layout[l.from][0]} y1={plan.layout[l.from][1]} x2={plan.layout[l.to][0]} y2={plan.layout[l.to][1]} stroke={l.kind==='inversion'?'#6dded4':'#f2cb77'} strokeWidth="1.1" strokeDasharray="2 1"/>)}
          {plan.layout.map(([x,y],i)=>plan.ids[i]&&<g key={i}><circle cx={x} cy={y} r="4" fill="#132d3b" stroke={plan.cover.includes(i)?'#6dded4':'#b8ced0'} strokeWidth=".9"/><text x={x} y={y+1} fontSize="2.7" fontWeight="bold" textAnchor="middle" fill="#fff">{slots[i]}</text></g>)}
        </svg>
      </div>
      <div className="movement-planner__details">
        <div className="movement-planner__coverage"><div><span>{tr("Rest defence")}</span><strong className={plan.cover.length<plan.required?'is-risk':''}>{plan.cover.length}/{plan.required}</strong></div><div><span>{tr("Planned movement connections")}</span><strong>{plan.links.length}</strong></div></div>
        <p className="hm-note">{plan.cover.length<plan.required?tr("Not enough holding players to cover forward runs."):tr("Holding players provide sufficient planned coverage.")}</p>
        {plan.links.length===0?<p className="hm-note">{tr("No compatible role combinations. Adjust in-possession roles and duties.")}</p>:<ul className="movement-planner__links">{plan.links.map(l=><li key={l.from+'-'+l.to}><span className="movement-planner__link-kind">{kindLabel(l.kind)}</span><strong>{name(l.from)} · {name(l.to)}</strong><small>{tr("Shared playing time")} · {Math.round(l.familiarity*100)}%</small><div className="movement-planner__meter"><span style={{width:(l.familiarity*100)+'%'}}/></div></li>)}</ul>}
        <p className="hm-note">{tr("Planned combinations affect match strength; this is not observed match movement.")}</p>
      </div>
    </div></>}
  </section>;
}

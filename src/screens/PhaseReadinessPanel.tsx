import {phaseKnowledge,phaseReadiness,phaseShapeKnowledge} from '../engine/phase-familiarity';
import {phaseTrainingPlan} from '../engine/movement-training';
import {phaseRolesInXiOrder} from '../engine/phase-roles';
import {roleKnowledge} from '../engine/role-familiarity';
import {formationLabel} from '../engine/match';
import {ROLE_BY_ID} from '../engine/roles';
import {pName} from '../engine/namesakes';
import type {GameState} from '../engine/types';
import {tr} from '../i18n';
import {FormationThumbnail} from './TacticalSelect';

export default function PhaseReadinessPanel({g,details=false}:{g:GameState;details?:boolean}){
  const active=g.tactics?.slots[g.tactics.active],source={formation:g.formation,attFormation:g.attFormation,defFormation:g.defFormation,roles:g.roles,attRoles:active?.attRoles,defRoles:active?.defRoles};
  const xi=g.lineup.map(id=>g.players[id]),players=xi.filter(p=>p&&p.clubId===g.userClubId);
  const rows=phaseTrainingPlan(g).map(p=>({...p,knowledge:phaseReadiness(players.map(phaseKnowledge),p.phase,p.shape),roles:phaseRolesInXiOrder(source,p.phase)}));
  const weak=rows.reduce((a,b)=>a.knowledge<=b.knowledge?a:b);
  return <div className="route-readiness">
    <h3 className="pg-h">{tr("Tactical rehearsal readiness")}</h3>
    <div className="training-readiness__grid">{rows.map(r=><div key={r.phase}>
      <div style={{display:'flex',alignItems:'center',gap:8}}><FormationThumbnail formation={r.shape}/><div><span className="fd-label">{tr(r.phase==='attack'?'With the ball':'Without the ball')}</span><strong>{formationLabel(r.shape)}</strong></div></div>
      <strong>{players.length?Math.round(r.knowledge)+'%':'—'}</strong><progress max={100} value={players.length?r.knowledge:0} aria-label={tr(r.phase==='attack'?'Attacking rehearsal':'Defensive rehearsal')}/>
      <small className="hm-note">{tr("Scheduled rehearsal gain")}: +{r.gain.toFixed(1)}</small>
    </div>)}</div>
    <p className="hm-note">{!players.length?tr("Select a lineup to assess readiness."):rows[0].gain+rows[1].gain===0?tr("Schedule tactical sessions to build phase familiarity."):Math.abs(rows[0].knowledge-rows[1].knowledge)>=5?tr(weak.phase==='attack'?'Assistant: prioritise attacking rehearsal.':'Assistant: prioritise defensive rehearsal.'):tr("Assistant: phase readiness is balanced.")}</p>
    {details&&<details><summary>{tr("Starting XI rehearsal details")}</summary><div className="fd-table-wrap"><table className="fd-table"><thead><tr><th>{tr("Player")}</th>{rows.map(r=><th key={r.phase}>{tr(r.phase==='attack'?'With the ball':'Without the ball')}</th>)}</tr></thead><tbody>{xi.flatMap((p,i)=>p&&p.clubId===g.userClubId?[<tr key={p.id}><td>{pName(p)}</td>{rows.map(r=>{const role=r.roles[i],k=roleKnowledge(p),shape=Math.round(phaseShapeKnowledge(phaseKnowledge(p),r.phase,r.shape));return <td key={r.phase}><strong>{shape}%</strong>{role&&<div className="fd-muted">{tr(ROLE_BY_ID[role.role]?.name??role.role)} · {role.duty} · {tr("Role")}: {Math.round(k?.roles[role.role]??50)}% · {tr("Duty")}: {Math.round(k?.duties[role.role+':'+role.duty]??50)}%</div>}</td>;})}</tr>]:[])}</tbody></table></div></details>}
    <p className="hm-note">{tr("Phase knowledge starts at 50%; actual gains depend on condition, fatigue and workload. Scheduled gains assume all tactical sessions take place.")}</p>
  </div>;
}

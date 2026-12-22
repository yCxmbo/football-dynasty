import { useState } from 'react';
import { oppositionMatchups, type MatchupSuggestion } from '../engine/opposition-matchups';
import { confidenceLabel, estimateRange, type ScoutingConfidence } from '../engine/opposition-confidence';
import type { Lane } from '../engine/tactical-analysis';
import type { RolePhase } from '../engine/phase-roles';
import type { OppReport } from '../engine/opposition';
import type { GameState } from '../engine/types';
import { formationLabel } from '../engine/match';
import { withDefaults } from '../engine/instructions';
import { saveActive } from '../engine/tactics';
import { pName } from '../engine/namesakes';
import { tr } from '../i18n';

const laneName=(l:Lane)=>l==='left'?tr("Left flank"):l==='right'?tr("Right flank"):tr("Central channel");
const suggestionLabel=(s:MatchupSuggestion)=>s.kind==='attack'?(s.lane==='centre'?tr("Attack through the middle"):tr("Attack through the flanks")):(s.lane==='centre'?tr("Defend more narrowly"):tr("Defend more widely"));
export default function OppMatchups({g,report,confidence,update}:{g:GameState;report:OppReport;confidence:ScoutingConfidence;update?:(fn:(d:GameState)=>void)=>void}){
  const [phase,setPhase]=useState<RolePhase>('attack');
  const tactic=g.tactics?.slots[g.tactics.active];
  // The root formation and lineup are authoritative, including changes from other screens.
  const source={formation:g.formation,attFormation:g.attFormation,defFormation:g.defFormation,roles:g.roles,attRoles:tactic?.attRoles,defRoles:tactic?.defRoles};
  const a=oppositionMatchups(source,phase,g.lineup.map(id=>g.players[id]),report.formation,report.xi.map(x=>g.players[x.id]),confidence);
  const attack=phase==='attack',s=a.suggestion,current=withDefaults(g.instructions);
  const applied=s&&Object.entries(s.change).every(([key,v])=>current[key as keyof typeof current]===v);
  const name=(id:string)=>g.players[id]?pName(g.players[id]):id;
  return <div className="opp__prep opp-matchups">
    <div className="tactical-library__head"><div><h3 className="pg-h">{tr("Projected opposition matchups")}</h3><p className="hm-note">{tr("Your phase shape against their likely starting formation. Positions are projections, not tracked match events.")}</p></div>
    <div className="fd-seg" role="group" aria-label={tr("Tactical phase")}>
      <button type="button" className={'fd-seg__opt'+(attack?' is-on':'')} aria-pressed={attack} onClick={()=>setPhase('attack')}>{tr("In possession")}</button>
      <button type="button" className={'fd-seg__opt'+(!attack?' is-on':'')} aria-pressed={!attack} onClick={()=>setPhase('defence')}>{tr("Out of possession")}</button>
    </div></div>
    <p className="hm-note">{tr("Lineup confidence")}: {tr(confidenceLabel(confidence.lineup))} · {tr("Attribute confidence")}: {tr(confidenceLabel(confidence.attributes))}</p>
    {!a.complete?<p className="hm-note">{tr("A complete predicted XI for both teams is needed for matchup estimates.")}</p>:<>
      <div className="opp-matchups__grid"><div className="movement-planner__pitch">
        <div className="movement-planner__pitch-label">{formationLabel(a.formation)} · {formationLabel(a.opponentFormation)}</div>
        <svg viewBox="0 0 100 100" role="img" aria-label={tr("Overlaid projected formations")}>
          {a.lanes.map((l,i)=><rect key={l.lane} x={3+i*94/3} y={attack?3:50} width={94/3} height={47} fill={!a.reliable||l.edge<=0?'#ffffff08':attack?'#6ad8c42b':'#f4ad8938'} stroke="#b2e5d038" strokeWidth=".4"/>)}
          <rect x="3" y="3" width="94" height="94" rx="1" fill="none" stroke="#c4e4d488" strokeWidth=".5"/>
          <path d="M3 50H97 M27 3V20H73V3 M27 97V80H73V97" fill="none" stroke="#c4e4d488" strokeWidth=".5"/><circle cx="50" cy="50" r="10" fill="none" stroke="#c4e4d488" strokeWidth=".5"/>
          {a.duels.map(d=><line key={d.attacker.slot} x1={d.attacker.x} y1={d.attacker.y} x2={d.defender.x} y2={d.defender.y} stroke="#e3ebc7" strokeWidth=".45" strokeDasharray="1.4 1.2"/>)}
          {a.theirs.map(p=><g key={'t'+p.slot}><rect x={p.x-3.6} y={p.y-3.6} width="7.2" height="7.2" rx="1.1" fill="#79493c" stroke="#ffd0af" strokeWidth=".65"/><text x={p.x} y={p.y+1} fill="#fff" fontSize="2.5" textAnchor="middle">{p.position}</text></g>)}
          {a.ours.map(p=><g key={'u'+p.slot}><circle cx={p.x} cy={p.y} r="3.9" fill="#143242" stroke="#6dded4" strokeWidth=".75"/><text x={p.x} y={p.y+1} fill="#fff" fontSize="2.5" textAnchor="middle">{p.position}</text></g>)}
        </svg>
        <div className="opp-matchups__legend"><span><i/>{tr("Our XI")}</span><span><i/>{tr("Their XI")}</span></div>
      </div>
      <div className="opp-matchups__readout">
        {!a.reliable?<p className="hm-note">{tr("Scouting evidence is too limited for reliable overload or matchup recommendations.")}</p>:<>
          <h4 className="pg-h">{attack?tr("Our attacking numbers"):tr("Their attacking numbers")}</h4>
          <div className="opp-matchups__lanes">{a.lanes.map(l=><div key={l.lane}><span>{laneName(l.lane)}</span><strong>{l.attackers.length} : {l.defenders.length}</strong><small className={l.edge>0?(attack?'pred-up':'pred-down'):'fd-muted'}>{l.edge>0?'+'+l.edge:l.edge} · {l.edge>0?tr("Attacking overload"):l.edge===0?tr("Equal numbers"):tr("Defensive surplus")}</small></div>)}</div>
          <p className="hm-note">{tr("Counts compare advanced attacking slots with deeper defending slots in each lane. Left and right are from your team's perspective.")}</p>
          {s?<div className="tac-field"><strong>{suggestionLabel(s)}</strong><p className="hm-note">{laneName(s.lane)} · {s.kind==='attack'?tr("Use the numerical opportunity, but concentrating play makes attacks more predictable."):tr("Protect the threatened lane, but changing defensive width can expose other spaces.")}</p>{update?<button type="button" disabled={!!applied} className="tactical-secondary" onClick={()=>{if(window.confirm(tr("Apply this matchup adjustment to the active tactic? Tactical familiarity may decrease.")))update(d=>saveActive(d,{instr:s.change}));}}>{applied?tr("Already active"):tr("Apply adjustment")}</button>:null}</div>:<p className="hm-note">{tr("No clear lane-specific instruction change is recommended.")}</p>}
        </>}
      </div></div>
      {a.reliable&&<><h4 className="pg-h">{tr("Nearest projected defensive matchups")}</h4>
      {a.duels.length?<div className="opp-matchups__duels">{a.duels.map(d=><div key={d.attacker.slot}><span>{name(d.attacker.player.id)} <small>({d.attacker.position})</small></span><span className="fd-muted">{tr("vs")}</span><span>{name(d.defender.player.id)} <small>({d.defender.position})</small></span>{d.ourRating!==undefined&&d.theirRating!==undefined&&<small>{tr("Our XI")}: {d.ourRating.toFixed(1)}/20 · {tr("Their XI")}: {estimateRange(d.theirRating,confidence.attributes)}/20</small>}</div>)}</div>:<p className="hm-note">{tr("No nearby projected defensive matchups in the advanced areas.")}</p>}
      <p className="hm-note">{confidence.attributes<75?tr("Individual attribute comparisons are withheld until scouting confidence is high."):tr("Attribute estimates compare dribbling, movement and technique with marking, tackling, positioning and pace. They are not duel probabilities.")}</p></>}
    </>}
  </div>;
}
